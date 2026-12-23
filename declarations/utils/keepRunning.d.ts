/**
 * Node stops the process when a rejected promise has no handler: one unexpected error would stop the
 * API for everybody. Only the stack is logged: the error itself may hold secrets (axios errors).
 */
export declare function keepRunningAfterRejections(): void;
