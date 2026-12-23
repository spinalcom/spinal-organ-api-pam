/*
 * Copyright 2022 SpinalCom - www.spinalcom.com
 *
 * This file is part of SpinalCore.
 *
 * Please read all of the following terms and conditions
 * of the Free Software license Agreement ("Agreement")
 * carefully.
 *
 * This Agreement is a legally binding contract between
 * the Licensee (as defined below) and SpinalCom that
 * sets forth the terms and conditions that govern your
 * use of the Program. By installing and/or using the
 * Program, you agree to abide by all the terms and
 * conditions stated or referenced herein.
 *
 * If you do not agree to abide by these terms and
 * conditions, do not demonstrate your acceptance and do
 * not install or use the Program.
 * You should have received a copy of the license along
 * with this file. If not, see
 * <http://resources.spinalcom.com/licenses.pdf>.
 */

import { NextFunction } from "express";
import { Server as HttpServer } from "http";
import { SpinalNode } from "spinal-env-viewer-graph-service";
import { SECURITY_MESSAGES } from "../../constant";
import { WebsocketLogsService, AuthentificationService, BuildingService, TokenService, SEND_EVENT, RECEIVE_EVENT } from "../../services";
import { isUnknownInBuilding, profileHasAccessToBuilding } from "../bos/utils";
import { Server, Socket } from "socket.io";
import { CONNECTION_EVENT, DISCONNECTION_EVENT } from "spinal-service-pubsub-logs";
import { v4 as uuidv4 } from "uuid";
import { logRequestError } from "../../utils/logRequestError";
import { OtherError } from "../../security/AuthError";
import { getBrowserAuthToken, isAllowedBrowserOrigin } from "../../security/session";

const SocketClient = require("socket.io-client");

const logInstance = WebsocketLogsService.getInstance();

/** who is connected: Auth only puts "userInfo" in the token of a user that has a single platform */
function callerInfo(tokenInfo: any): { id: string; userName: string } {
  const { userInfo, userId, applicationId, userName } = tokenInfo;
  return { id: userInfo?.id || userId || applicationId, userName: userInfo?.userName || userInfo?.name || userName };
}

interface IOpenConnection {
  token: string;
  buildingId: string;
  clientSocket: Socket;
  bosSocket: Socket;
}

export default class WebSocketServer {
  private _openConnections: Set<IOpenConnection> = new Set();
  private _io: Server;
  private _clientToServer: Map<string, Socket> = new Map();
  private _serverToClient: Map<string, Socket> = new Map();
  private _buildingMap: Map<string, SpinalNode> = new Map();
  private _sessionToUserInfo: Map<string, any> = new Map();

  //   private _reInitLogData = lodash.debounce(
  //     (building: SpinalNode, receiverId?: string, restart?) =>
  //       logInstance.webSocketSendData(building, receiverId, restart),
  //     2000
  //   );

  constructor(server: HttpServer) {
    this._io = new Server(server, {
      // the session cookie is sent only to the allowed portals (CORS_ALLOWED_ORIGINS)
      cors: {
        origin: (origin, callback) => callback(null, !origin || isAllowedBrowserOrigin(origin)),
        credentials: true,
      },
    });
    logInstance.setIo(this._io);
  }

  public async initialize(): Promise<void> {
    this._initNameSpace();
    this._initMiddleware();
    this._scheduleAccessCheck();
  }

  /** access is checked when a client connects, then regularly: it may be withdrawn while the connection is open */
  private _scheduleAccessCheck() {
    const delay = parseInt(process.env.WEBSOCKET_ACCESS_CHECK_TIME) || 30 * 1000;
    setTimeout(async () => {
      await this._closeForbiddenConnections().catch((error) => logRequestError("Could not check the open connections", error));
      this._scheduleAccessCheck();
    }, delay).unref();
  }

  private async _closeForbiddenConnections() {
    const tokens: Map<string, Promise<any>> = new Map(); // a client may have several connections

    await Promise.all([...this._openConnections].map(async (connection) => {
      const { token, buildingId, clientSocket, bosSocket } = connection;
      if (clientSocket.connected) {
        if (!tokens.has(token)) tokens.set(token, this._checkToken(token));
        if (await this._isStillAllowed(tokens.get(token), buildingId)) return;
      }

      this._openConnections.delete(connection);
      clientSocket.disconnect();
      bosSocket.disconnect();
    }));
  }

  private async _isStillAllowed(token: Promise<any>, buildingId: string): Promise<boolean> {
    try {
      const tokenInfo = await token;
      const building = await BuildingService.getInstance().getBuildingById(buildingId);
      if (!building) return false;
      await this._checkIfUserHasAccess(tokenInfo, building);
      return true;
    } catch (error) {
      return error instanceof OtherError; // Auth does not answer: that withdraws nothing
    }
  }

  private _initNameSpace() {
    this._io.on("connection", (socket: Socket) => {
      console.log(socket.id, "is connected");
    });

    this._io.of(/.*/).use(async (socket: Socket, next: NextFunction) => {
      let err;

      try {
        // let client = this._serverToClient.get((<any>socket).sessionID || socket.id);
        // if (client && client.connected) {
        //     this._associateClientAndServer(client, socket);
        // } else {
        const tokenInfo = await this._getToken(socket);
        const building = await this._getBuilding(socket);
        const access = await this._checkIfUserHasAccess(tokenInfo, building);
        const client = await this._createClient(building, socket, tokenInfo);
        this._associateClientAndServer(client, socket);
        this._openConnections.add({ token: tokenInfo.token, buildingId: building.getId().get(), clientSocket: socket, bosSocket: client });

        // }
      } catch (error) {
        err = error;
      }

      next(err);
    });
  }

  private _initMiddleware() {
    this._io.use((socket: Socket, next: NextFunction) => {
      next();
    });
  }

  private async _getToken(socket: Socket) {
    const { header, headers, auth, query } = <any>socket.handshake;
    // a browser gets the httpOnly session cookie in the handshake headers (Auth secure-cookie)
    const token = auth?.token || header?.token || query?.token || getBrowserAuthToken({ headers: headers || {} });
    if (!token) throw new Error(SECURITY_MESSAGES.INVALID_TOKEN);

    return this._checkToken(token);
  }

  private async _checkToken(token: string): Promise<any> {
    const tokenInfo: any = await TokenService.getInstance().tokenIsValid(token);
    if (!tokenInfo) throw new Error(SECURITY_MESSAGES.INVALID_TOKEN);
    return tokenInfo;
  }

  private async _getBuilding(socket: Socket): Promise<SpinalNode> {
    const _url = socket.nsp.name;
    const index = _url.split("/").findIndex((el) => el.toLowerCase() === "building");
    const buildingId = index !== -1 ? _url.split("/")[index + 1] : undefined;

    if (!buildingId) throw new Error("Invalid building id");

    const building = await BuildingService.getInstance().getBuildingById(buildingId);
    if (!building) throw new Error(`No building found for ${buildingId}`);

    this._buildingMap.set(buildingId, building);
    return building;
  }

  private async _checkIfUserHasAccess(tokenInfo: any, building: SpinalNode) {
    const isAppProfile = tokenInfo.profile.appProfileBosConfigId ? true : false;
    const profileId = tokenInfo.profile.appProfileBosConfigId || tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.profileId;
    const access = await profileHasAccessToBuilding(profileId, building.getId().get(), isAppProfile);
    if (!access) throw new Error(SECURITY_MESSAGES.UNAUTHORIZED);

    return access;
  }

  private _createClient(building: SpinalNode, socket: Socket, tokenInfo: any): Promise<Socket> {
    // const sessionId = tokenInfo.userInfo?.id;
    const sessionId = uuidv4();
    const token = tokenInfo.token;

    const userInfo = callerInfo(tokenInfo);
    if (sessionId) this._sessionToUserInfo.set(sessionId, userInfo);

    return new Promise((resolve, reject) => {
      const api_url = building.info.apiUrl.get();
      const client = SocketClient(api_url, {
        auth: { token, sessionId, building: building?.info?.get() },
        transports: ["websocket"], // the only one bos_config accepts
        reconnection: false,
      });

      client.on("connect", () => {
        console.log(userInfo.userName || userInfo.id, "is connected");
      });

      client.on("session_created", async (id) => {
        this._sessionToUserInfo.set(id, userInfo);

        socket.emit("session_created", id);
        client["sessionId"] = id;
        socket["sessionId"] = id;
        await this._saveConnectionLog(client);
        resolve(client);
      });

      client.on("connect_error", (err) => {
        client.close();
        if (err.type === "TransportError" || err.message === "timeout") return reject(new Error(SECURITY_MESSAGES.BUILDING_NO_ANSWER));

        const unknown = TokenService.getInstance().isAppToken(tokenInfo) && isUnknownInBuilding(err.message);
        reject(unknown ? new Error(SECURITY_MESSAGES.UNKNOWN_IN_BUILDING) : err);
      });
    });
  }

  private _associateClientAndServer(pamToBosSocket: Socket, clientToPamSocket: Socket) {
    this._serverToClient.set((<any>clientToPamSocket).sessionId || clientToPamSocket.id, pamToBosSocket);
    this._clientToServer.set((<any>pamToBosSocket).sessionId || pamToBosSocket.id, clientToPamSocket);

    this._listenConnectionAndDisconnection(pamToBosSocket, clientToPamSocket);
    this._listenAllEvent(pamToBosSocket, clientToPamSocket);
  }

  private _listenAllEvent(pamToBosSocket: Socket, clientToPamSocket: Socket) {
    pamToBosSocket.onAny(async (eventName, ...data) => {
      const emitter: any = this._clientToServer.get((<any>pamToBosSocket).sessionId || pamToBosSocket.id);
      if (emitter) {
        const emitterInfo = this._sessionToUserInfo.get(emitter.sessionId);

        await this._createWebsocketLog(pamToBosSocket, eventName, data[0], emitterInfo, SEND_EVENT);

        emitter.emit(eventName, ...data);

        const name = emitterInfo.userName || emitter.sessionId;
        console.log(`receive "${eventName}" request from bos and send it to client [${name}]`, data);
      }
    });

    clientToPamSocket.onAny(async (eventName, ...data) => {
      const emitter: any = this._serverToClient.get((<any>clientToPamSocket).sessionId || clientToPamSocket.id);

      if (emitter) {
        const emitterInfo = this._sessionToUserInfo.get(emitter.sessionId);

        await this._createWebsocketLog(emitter, eventName, data[0], emitterInfo, RECEIVE_EVENT);

        emitter.emit(eventName, ...data);

        const name = emitterInfo.userName || emitter.sessionId;
        console.log(`receive request from client [${name}] and send it to bos`);
      }
    });
  }

  private _listenConnectionAndDisconnection(pamToBosSocket: Socket, clientToPamSocket: Socket) {
    // pamToBosSocket.on('connect', async () => {
    //   const emitter: any = this._clientToServer.get(
    //     (<any>pamToBosSocket).sessionId || pamToBosSocket.id
    //   );

    //   // if (emitter) {
    //   //   const emitterInfo = this._sessionToUserInfo.get(emitter.sessionId);
    //   //   // console.log('save connection log');
    //   //   // await this._createWebsocketLog(
    //   //   //   pamToBosSocket,
    //   //   //   CONNECTION_EVENT,
    //   //   //   undefined,
    //   //   //   emitterInfo,
    //   //   //   CONNECTION_EVENT
    //   //   // );
    //   // }

    //   // // const emitter = this._clientToServer.get((<any>client).sessionID || client.id);
    //   // // if (emitter) emitter.emit(eventName, ...data);
    // });

    pamToBosSocket.on("disconnect", async (reason) => {
      const emitter: any = this._clientToServer.get((<any>pamToBosSocket).sessionId || pamToBosSocket.id);
      if (emitter) {
        const emitterInfo = this._sessionToUserInfo.get(emitter.sessionId);
        console.log(emitterInfo.userName || emitter.sessionId, "is disconnected", reason);
        emitter.disconnect();
      }
    });

    // clientToPamSocket.on('connect', async () => {
    //   const emitterInfo = this._sessionToUserInfo.get(
    //     (<any>clientToPamSocket).sessionId
    //   );
    //   console.log(emitterInfo.userName, 'is connected');

    //   await this._createWebsocketLog(
    //     pamToBosSocket,
    //     CONNECTION_EVENT,
    //     undefined,
    //     emitterInfo,
    //     CONNECTION_EVENT
    //   );

    //   // const emitter = this._serverToClient.get((<any>server).sessionId || server.id);
    //   // if (emitter) emitter.emit(eventName, ...data);
    // });

    clientToPamSocket.on("disconnect", async (reason) => {
      const emitter: any = this._serverToClient.get((<any>clientToPamSocket).sessionId || clientToPamSocket.id);

      if (emitter) {
        const emitterInfo = this._sessionToUserInfo.get(emitter.sessionId);
        console.log(emitterInfo.userName || emitter.sessionId, "is disconnected", reason);

        emitter.disconnect();

        await this._createWebsocketLog(emitter, DISCONNECTION_EVENT, undefined, emitterInfo, DISCONNECTION_EVENT);
      }
    });
  }

  private _createWebsocketLog(socket: Socket, eventName: string, dataSent: any, userInfo: any, type: string) {
    try {
      return this._addWebsocketLog(socket, eventName, dataSent, userInfo, type);
    } catch (error) {
      logRequestError("Could not write the websocket log", error); // the values go on
    }
  }

  private _addWebsocketLog(socket: Socket, eventName: string, dataSent: any, userInfo: any, type: string) {
    const buildingId = (socket as any).auth.building.id;
    const building = this._buildingMap.get(buildingId);

    const targetInfo = { id: userInfo.id, name: userInfo.userName };
    // let type, action;

    // type = sendItToClient ? SEND_EVENT : RECEIVE_EVENT;

    let action;
    const nodeInfo = dataSent?.data?.node;
    const event = dataSent?.data?.event?.type || eventName;

    if (type === RECEIVE_EVENT || type === SEND_EVENT) action = `${type}_${event}_event`;
    else action = type;

    return logInstance.createLog(building, type, action, targetInfo, nodeInfo);
    // return logInstance.createLog(building, type, status, targetInfo);
  }

  async _saveConnectionLog(socket: any) {
    const emitterInfo = this._sessionToUserInfo.get(socket.sessionId);
    //   // console.log('save connection log');
    await this._createWebsocketLog(socket, CONNECTION_EVENT, undefined, emitterInfo, CONNECTION_EVENT);
  }
}

export { WebSocketServer };
