"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateUrlToBosController = void 0;
const tsoa_1 = require("tsoa");
const constant_1 = require("../constant");
const express = __importStar(require("express"));
const authentication_1 = require("../security/authentication");
const authorization_service_1 = __importDefault(require("../services/authorization.service"));
const buildingOpening_service_1 = require("../services/buildingOpening.service");
const utils_1 = require("../security/utils");
let GenerateUrlToBosController = class GenerateUrlToBosController extends tsoa_1.Controller {
    constructor() {
        super();
    }
    async generateUrlToBos(req, buildingId) {
        this.setHeader("Cache-Control", "no-store");
        try {
            const profile = await (0, authentication_1.getProfileNode)(req);
            const buildingNode = await authorization_service_1.default.getInstance().profileHasAccessToNode(profile, buildingId);
            if (!buildingNode) {
                this.setStatus(constant_1.HTTP_CODES.UNAUTHORIZED);
                return { message: "You don't have access to this building" };
            }
            const token = (0, utils_1.getToken)(req);
            const opening = await buildingOpening_service_1.BuildingOpeningService.getInstance().open(buildingNode.info.get(), token);
            this.setStatus(constant_1.HTTP_CODES.OK);
            return opening;
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
};
exports.GenerateUrlToBosController = GenerateUrlToBosController;
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Post)("/generate_url_to_bos/{buildingId}"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Path)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], GenerateUrlToBosController.prototype, "generateUrlToBos", null);
exports.GenerateUrlToBosController = GenerateUrlToBosController = __decorate([
    (0, tsoa_1.Route)("/api/v1/pam"),
    (0, tsoa_1.Tags)("Auth"),
    __metadata("design:paramtypes", [])
], GenerateUrlToBosController);
//# sourceMappingURL=generateUrlToBos.controller.js.map