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
exports.initializeDatabase = initializeDatabase;
const spinal_core_connectorjs_type_1 = require("spinal-core-connectorjs_type");
const spinal_model_graph_1 = require("spinal-model-graph");
const path = __importStar(require("path"));
const constant_1 = require("../constant");
/**
 * Initializes the database by loading an existing configuration file or creating a new one.
 *
 * @export
 * @param {spinal.FileSystem} sessionFilesystem
 * @param {string} directory_path
 * @param {string} configFileName
 * @return {*}  {Promise<SpinalGraph>}
 */
function initializeDatabase(sessionFilesystem, directory_path, configFileName) {
    return new Promise((resolve) => {
        spinal_core_connectorjs_type_1.spinalCore.load(sessionFilesystem, path.resolve(`${directory_path}/${configFileName}`), (graph) => resolve(graph), () => sessionFilesystem.load_or_make_dir(directory_path, (directory) => {
            resolve(_createFile(directory, configFileName));
        }));
    });
}
function _createFile(directory, configFileName) {
    const graph = new spinal_model_graph_1.SpinalGraph(configFileName);
    directory.force_add_file(configFileName, graph, { model_type: constant_1.CONFIG_FILE_MODEl_TYPE });
    return graph;
}
//# sourceMappingURL=initializeDatabase.js.map