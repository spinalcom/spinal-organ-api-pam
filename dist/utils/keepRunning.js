"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keepRunningAfterRejections = keepRunningAfterRejections;
/**
 * Node stops the process when a rejected promise has no handler: one unexpected error would stop the
 * API for everybody. Only the stack is logged: the error itself may hold secrets (axios errors).
 */
function keepRunningAfterRejections() {
    process.on("unhandledRejection", (reason) => {
        console.error("[api-pam] unhandled promise rejection, the API keeps running:", reason?.stack || String(reason));
    });
}
//# sourceMappingURL=keepRunning.js.map