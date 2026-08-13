export declare function recordOrder(orderId: string, amount: string, customerId: string, idempotencyKey: string): Promise<{
    id: string;
    aggregateId: string;
    eventType: string;
    payload: import("@prisma/client/runtime/client").JsonValue;
    version: number;
    timestamp: Date;
    idempotencyKey: string;
}>;
//# sourceMappingURL=orderService.d.ts.map