import { Server as HttpServer } from "http";
export default class WebSocketServer {
    private _openConnections;
    private _io;
    private _clientToServer;
    private _serverToClient;
    private _buildingMap;
    private _sessionToUserInfo;
    constructor(server: HttpServer);
    initialize(): Promise<void>;
    /** access is checked when a client connects, then regularly: it may be withdrawn while the connection is open */
    private _scheduleAccessCheck;
    private _closeForbiddenConnections;
    private _isStillAllowed;
    private _initNameSpace;
    private _initMiddleware;
    private _getToken;
    private _checkToken;
    private _getBuilding;
    private _checkIfUserHasAccess;
    private _createClient;
    private _associateClientAndServer;
    private _listenAllEvent;
    private _listenConnectionAndDisconnection;
    private _createWebsocketLog;
    private _addWebsocketLog;
    _saveConnectionLog(socket: any): Promise<void>;
}
export { WebSocketServer };
