export declare function dailySettlement(date: string, idempotencyKey: string): Promise<{
    id: string;
    aggregateId: string;
    eventType: string;
    payload: import("@prisma/client/runtime/client").JsonValue;
    version: number;
    timestamp: Date;
    idempotencyKey: string;
}>;
//# sourceMappingURL=settlementService.d.ts.map