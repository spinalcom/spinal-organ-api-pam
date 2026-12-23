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
Object.defineProperty(exports, "__esModule", { value: true });
exports.useProxyToHub = useProxyToHub;
exports.useViewMiddleWare = useViewMiddleWare;
exports.initSwagger = initSwagger;
exports.useApiMiddleWare = useApiMiddleWare;
exports.defaultBody = defaultBody;
exports.errorHandler = errorHandler;
/////////////////////////////////////
//          Middleware             //
/////////////////////////////////////
const express = __importStar(require("express"));
const tsoa_1 = require("tsoa");
const constant_1 = require("../constant");
const path = __importStar(require("path"));
const swaggerUi = __importStar(require("swagger-ui-express"));
const AuthError_1 = require("../security/AuthError");
var proxy = require('express-http-proxy');
function useProxyToHub(app) {
    const HUB_HOST = `${process.env.HUB_PROTOCOL}://${process.env.HUB_HOST}:${process.env.HUB_PORT}`;
    const proxyHub = proxy(HUB_HOST, {
        limit: '1tb',
        proxyReqPathResolver: (req) => req.originalUrl
    });
    for (const routeToProxy of constant_1.routesToProxy) {
        app.use(routeToProxy, proxyHub);
    }
}
function useViewMiddleWare(app) {
    // const oneDay = 1000 * 60 * 60 * 24;
    const root = path.resolve(__dirname, '..');
    app.use(express.static(root));
    app.get('/', (req, res) => {
        res.redirect('/docs');
    });
}
function initSwagger(app) {
    app.use('/swagger.json', (req, res) => {
        res.sendFile(path.resolve(__dirname, '../swagger/swagger.json'));
    });
    app.get('/logo.png', (req, res) => {
        res.sendFile('spinalcore.png', { root: path.resolve(__dirname, './assets') });
    });
    app.use('/docs', swaggerUi.serve, async (req, res) => {
        return res.send(swaggerUi.generateHTML(await Promise.resolve().then(() => __importStar(require('../swagger/swagger.json')))));
    });
}
function useApiMiddleWare(app) {
    app.use(express.json({ limit: '500mb' }));
    app.use(express.urlencoded({ extended: true, limit: '500mb' }));
    app.use(defaultBody);
}
// Express 5 leaves req.body undefined when no parser ran; Express 4 (body-parser 1) set it to {}
function defaultBody(req, res, next) {
    if (req.body === undefined)
        req.body = {};
    next();
}
function errorHandler(err, req, res, next) {
    if (res.headersSent) { // the response has already started: nothing more can be sent
        console.error(err);
        return;
    }
    if (err instanceof tsoa_1.ValidateError) {
        return res.status(constant_1.HTTP_CODES.BAD_REQUEST).send(_formatValidationError(err));
    }
    if (err instanceof AuthError_1.AuthError) {
        return res.status(constant_1.HTTP_CODES.UNAUTHORIZED).send({ message: err.message });
    }
    if (err instanceof AuthError_1.OtherError) {
        return res.status(err.code).send({ message: err.message });
    }
    if (err instanceof Error) {
        return res.status(constant_1.HTTP_CODES.INTERNAL_ERROR).json({
            message: 'Internal Server Error',
        });
    }
    next();
}
function _formatValidationError(err) {
    err;
    return {
        message: 'Validation Failed',
        details: err?.fields,
    };
}
//# sourceMappingURL=expressMiddlewares.js.map