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

import axios from "axios";
import { API_ROUTES_CONTEXT_NAME, API_ROUTES_CONTEXT_TYPE, API_RELATION_NAME, API_ROUTE_TYPE, BUILDING_API_GROUP_NAME, BUILDING_API_GROUP_TYPE, CONTEXT_TO_API_ROUTE_GROUP_RELATION_NAME, PORTOFOLIO_API_GROUP_NAME, PORTOFOLIO_API_GROUP_TYPE, PTR_LST_TYPE } from "../constant";
import { SpinalContext, SpinalGraph, SpinalGraphService, SpinalNode } from "spinal-env-viewer-graph-service";
import { IApiRoute, ISwaggerFile, ISwaggerPath, ISwaggerPathData } from "../interfaces";
import { removeNodeReferences } from "../utils/authorizationUtils";
import { routeKey } from "../utils/apiRoute";


/**
 * Service for managing API routes in the SpinalCom system.
 * Handles CRUD operations for API routes, Swagger file uploads, and context/group management.
 * 
 * The `parentType` parameter can be either `BUILDING_API_GROUP_TYPE` ("BuildingApis") or `PORTOFOLIO_API_GROUP_TYPE` ("PortofolioApis").
 */
export class APIService {
    private static instance: APIService;
    public context: SpinalContext;

    // Private constructor for singleton pattern
    private constructor() { }

    /**
     * Returns the singleton instance of APIService.
     */
    public static getInstance(): APIService {
        if (!this.instance) this.instance = new APIService();
        return this.instance;
    }

    /**
     * Initializes the API routes context in the given graph.
     * Creates the context if it does not exist.
     * @param graph SpinalGraph instance
     */
    public async init(graph: SpinalGraph): Promise<SpinalContext> {
        this.context = await graph.getContext(API_ROUTES_CONTEXT_NAME);
        if (!this.context) {
            const spinalContext = new SpinalContext(API_ROUTES_CONTEXT_NAME, API_ROUTES_CONTEXT_TYPE);
            this.context = await graph.addContext(spinalContext);
        }
        return this.context;
    }

    /**
     * Creates a new API route node under the specified group type ("BuildingApis" or "PortofolioApis").
     * If the route already exists, returns the existing node.
     * @param routeInfo Route information
     * @param routeGroupType  group type ("BuildingApis" or "PortofolioApis")
     */
    public async createApiRoute(routeInfo: IApiRoute, routeGroupType: string): Promise<SpinalNode> {
        const apiAlreadyExist = await this.getApiRouteByRoute(routeInfo, routeGroupType);
        if (apiAlreadyExist) return apiAlreadyExist;

        const routeGroup = await this._getOrCreateRoutesGroup(routeGroupType);
        const { id, ...routeInfoWithoutId } = routeInfo; // Remove id from routeInfo

        const routeInfoFormatted = Object.assign({}, routeInfoWithoutId, { type: API_ROUTE_TYPE, name: routeInfo.route });
        const routeNode = new SpinalNode(routeInfoFormatted.name, routeInfoFormatted.type);

        for (const key in routeInfoFormatted) {
            if (Object.prototype.hasOwnProperty.call(routeInfoFormatted, key)) {
                const element = routeInfoFormatted[key];
                if (typeof routeNode.info[key] === "undefined") routeNode.info.add_attr({ [key]: element });
                else routeNode.info[key].set(element);
            }
        }

        return routeGroup.addChildInContext(routeNode, API_RELATION_NAME, PTR_LST_TYPE, this.context);
    }

    /**
     * Updates an existing API route node with new values.
     * @param routeId node Id of the route node
     * @param newValue New route data
     * @param routeGroupType  group type ("BuildingApis" or "PortofolioApis")
     */
    public async updateApiRoute(routeId: string, routeNewValue: IApiRoute, routeGroupType: string): Promise<SpinalNode> {
        const { id, type, ...propertiesToUpdate } = routeNewValue; // Remove id and type from properties to update

        const route = await this.getApiRouteById(routeId, routeGroupType);
        if (!route) throw new Error(`no api route Found for ${routeId}`);

        for (const key in propertiesToUpdate) {
            if (Object.prototype.hasOwnProperty.call(propertiesToUpdate, key) && route.info[key]) {
                const element = propertiesToUpdate[key];
                route.info[key].set(element);
            }
        }

        return route;
    }


    /**
     * Retrieves an API route node by its ID and group type.
     * @param routeId Route node ID
     * @param routeGroupType group type ("BuildingApis" or "PortofolioApis")
     */
    public async getApiRouteById(routeId: string, routeGroupType: string): Promise<void | SpinalNode> {

        const routeGroup = await this._getOrCreateRoutesGroup(routeGroupType);

        const routes = await routeGroup.getChildrenInContext(this.context);
        return routes.find(el => el.getId().get() === routeId);
    }

    /**
     * Retrieves an API route node by its route and method.
     * @param apiRoute Route information
     * @param routeGroupType Parent group type ("BuildingApis" or "PortofolioApis")
     */
    public async getApiRouteByRoute(apiRoute: IApiRoute, routeGroupType: string): Promise<void | SpinalNode> {
        const routeGroup = await this._getOrCreateRoutesGroup(routeGroupType);

        // Remove query parameters for matching
        const routesInGroup = await routeGroup.getChildrenInContext(this.context);
        const key = routeKey(apiRoute.method, apiRoute.route);

        return routesInGroup.find((routeNode) => routeKey(routeNode.info.method?.get(), routeNode.info.route?.get()) === key);
    }

    /**
     * Retrieves all API route nodes under the specified parent type group.
     * @param routeGroupType group type ("BuildingApis" or "PortofolioApis")
     */
    public async getAllApiRoute(routeGroupType: string): Promise<SpinalNode[]> {
        const routeGroup = await this._getOrCreateRoutesGroup(routeGroupType);
        return routeGroup.getChildrenInContext(this.context);
    }

    /**
     * Deletes an API route node by its ID and group type.
     * @param routeId Route node ID
     * @param routeGroupType group type ("BuildingApis" or "PortofolioApis")
     */
    public async deleteApiRoute(routeId: string, routeGroupType: string): Promise<string> {
        const route = await this.getApiRouteById(routeId, routeGroupType);
        if (!route) throw new Error(`no api route Found for ${routeId}`);

        await removeNodeReferences(route);
        await route.removeFromGraph();
        return routeId;
    }

    /**
     * Uploads and parses a Swagger file, creating API route nodes for each route defined.
     * @param buffer Swagger file buffer
     * @param routeGroupType Parent group type ("BuildingApis" or "PortofolioApis")
     */
    /**
     * Fetches a swagger (OpenAPI) file from its URL, for createRoutesFromSwaggerFile: the API fetches it,
     * so that the API giving it needs no CORS rule for the portal. http(s) only, no redirect, 10 MB at most.
     * @param url - The URL of the swagger file, e.g. https://api.example.com/swagger.json
     * @returns A promise that resolves to the file's content.
     */
    public async fetchSwaggerFile(url: string): Promise<Buffer> {
        let parsed: URL;
        try {
            parsed = new URL(String(url || "").trim());
        } catch (error) {
            throw { code: 400, message: "Invalid URL" };
        }
        if (!["http:", "https:"].includes(parsed.protocol)) throw { code: 400, message: "The URL must start with http:// or https://" };

        const response = await axios.get(parsed.toString(), {
            responseType: "arraybuffer",
            timeout: 15_000,
            maxRedirects: 0,
            maxContentLength: 10 * 1024 * 1024,
            headers: { Accept: "application/json" },
        }).catch((error) => {
            const status = error?.response?.status;
            throw { code: 400, message: status ? `The URL answered ${status}` : "The URL could not be reached" };
        });

        const buffer = Buffer.from(response.data);
        try {
            JSON.parse(buffer.toString());
        } catch (error) {
            throw { code: 400, message: "The URL does not give a JSON swagger file" };
        }
        return buffer;
    }

    public async createRoutesFromSwaggerFile(buffer: Buffer, routeGroupType): Promise<SpinalNode[]> {
        const swaggerData = await this._readBuffer(buffer);
        const routes = await this._formatSwaggerFile(swaggerData);
        if (!routes || routes.length === 0) throw new Error("No routes found in the Swagger file");

        const promises = [];

        for (const route of routes) {
            promises.push(this.createApiRoute(route, routeGroupType));
        }

        // Use Promise.allSettled to handle all promises and return only fulfilled ones
        return Promise.allSettled(promises).then((results) => {
            return results.reduce((validItems, result) => {
                if (result.status === "fulfilled" && result.value) {
                    validItems.push(result.value);
                }
                return validItems;
            }, [])
        }).catch((err) => {
            return Promise.reject(new Error(`Error creating routes from Swagger file: ${err.message}`));
        });

    }


    //////////////////////////////////////////////
    //                  PRIVATE                 //
    //////////////////////////////////////////////

    /**
     * Gets or creates the API routes group node for the given type.
     * @param type Group type ("BuildingApis" or "PortofolioApis")
     */
    private async _getOrCreateRoutesGroup(groupType: string) {
        const children = await this.context.getChildren([CONTEXT_TO_API_ROUTE_GROUP_RELATION_NAME]);
        let groupFound = children.find(el => el.getType().get() === groupType);

        if (groupFound) return groupFound;

        const name = groupType === BUILDING_API_GROUP_TYPE ? BUILDING_API_GROUP_NAME : PORTOFOLIO_API_GROUP_NAME;

        let node = new SpinalNode(name, groupType);
        return this.context.addChildInContext(node, CONTEXT_TO_API_ROUTE_GROUP_RELATION_NAME, PTR_LST_TYPE, this.context);
    }

    /**
     * Formats a Swagger file into an array of IApiRoute objects.
     * @param swaggerFile Swagger file object
     */
    private _formatSwaggerFile(swaggerFile: ISwaggerFile): Promise<IApiRoute[]> {
        try {
            const paths = swaggerFile.paths || [];
            const data: any = [];

            for (const key in paths) {
                if (Object.prototype.hasOwnProperty.call(paths, key)) {
                    for (const method of this._getRequestMethods(paths[key])) {
                        data.push({
                            route: key,
                            method: method.toUpperCase(),
                            tag: this._getRequestTags(paths[key][method]),
                            scope: this._getRequestScope(paths[key][method])
                        })
                    }
                }
            }

            return data;
        } catch (error) {
            throw new Error("Invalid swagger file");
        }
    }

    /**
     * Gets the HTTP method from a Swagger path object.
     * @param path Swagger path object
     */
    // a path may also hold "parameters", "summary"...
    private _getRequestMethods(path: ISwaggerPath): string[] {
        return Object.keys(path).filter((key) => /^(get|post|put|patch|delete|head|options)$/i.test(key));
    }

    private _getRequestTags(item: ISwaggerPathData): string {
        return (item.tags && item.tags[0]) || "";
    }

    /**
     * Gets the OAuth scope from a Swagger path data object.
     * @param item Swagger path data
     */
    private _getRequestScope(item: ISwaggerPathData): string {
        return (
            (item.security &&
                item.security[0] &&
                item.security[0].OauthSecurity &&
                item.security[0].OauthSecurity[0]) || ""
        );
    }

    /**
     * Reads and parses a buffer as a Swagger file object.
     * @param buffer Buffer containing Swagger JSON
     */
    private _readBuffer(buffer: Buffer): Promise<ISwaggerFile> {
        return JSON.parse(buffer.toString())
    }

    /**
     * Formats a route string into a regular expression for matching.
     * @param route Route string
     */
}
