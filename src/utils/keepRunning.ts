/**
 * Node stops the process when a rejected promise has no handler: one unexpected error would stop the
 * API for everybody. Only the stack is logged: the error itself may hold secrets (axios errors).
 */
export function keepRunningAfterRejections(): void {
    process.on("unhandledRejection", (reason: any) => {
        console.error("[api-pam] unhandled promise rejection, the API keeps running:", reason?.stack || String(reason));
    });
}
