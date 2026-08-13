export class VersionConflictError extends Error {
    constructor(message = "Version conflict: event already exists") {
        super(message);
        this.name = "VersionConflictError";
    }
}
export class IdempotencyKeyError extends Error {
    constructor(message = "Idempotency key already used") {
        super(message);
        this.name = "IdempotencyKeyError";
    }
}
export class StripeMockError extends Error {
    constructor(message) {
        super(message);
        this.name = "StripeMockError";
    }
}
export class LedgerImbalanceError extends Error {
    constructor(message) {
        super(message);
        this.name = "LedgerImbalanceError";
    }
}
//# sourceMappingURL=errors.js.map