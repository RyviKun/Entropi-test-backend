export declare function recordPayment(orderId: string, amount: string, customerId: string, idempotencyKey: string): Promise<{
    id: string;
    aggregateId: string;
    eventType: string;
    payload: import("@prisma/client/runtime/client").JsonValue;
    version: number;
    timestamp: Date;
    idempotencyKey: string;
}>;
//# sourceMappingURL=paymentService.d.ts.map