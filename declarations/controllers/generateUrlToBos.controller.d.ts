import { Controller } from "tsoa";
import * as express from "express";
import { IBuildingOpening } from "../interfaces";
export declare class GenerateUrlToBosController extends Controller {
    constructor();
    generateUrlToBos(req: express.Request, buildingId: string): Promise<IBuildingOpening | {
        message: string;
    }>;
}
