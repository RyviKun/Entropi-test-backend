// src/test/settlement.test.ts
import { describe, it, expect } from "@jest/globals";
import { recordOrder } from "../services/orderService.js";
import { recordPayment } from "../services/paymentService.js";
import { dailySettlement } from "../services/settlementService.js";
import { prisma } from "../lib/prisma.js";
describe("Daily Settlement", () => {
    it("should be idempotent (settle twice = same result)", async () => {
        const date = "2026-08-12";
        // Create and pay an order
        await recordOrder("order-settle", "100.00", "cust-1", "key-settle-1");
        await recordPayment("order-settle", "100.00", "cust-1", "key-settle-2");
        // First settlement
        const result1 = await dailySettlement(date, "settle-key-1");
        expect(result1.eventType).toBe("SettlementProcessed");
        // Check order is now SETTLED
        const order1 = await prisma.order.findUnique({
            where: { id: "order-settle" },
        });
        expect(order1?.status).toBe("SETTLED");
        // Second settlement with same idempotency key
        const result2 = await dailySettlement(date, "settle-key-1");
        expect(result2.idempotencyKey).toBe("settle-key-1");
        // Check no duplicate events/ledger entries
        const count = await prisma.eventLog.count({
            where: { idempotencyKey: "settle-key-1" },
        });
        expect(count).toBe(1);
        // Try a different key on same date – should skip already settled orders
        const result3 = await dailySettlement(date, "settle-key-2");
        expect(result3.eventType).toBe("SettlementProcessed");
        const payload = result3.payload;
        expect(payload.ordersSettled).toBe(0); // No new orders settled
        // Order should still be SETTLED, not duplicated
        const order2 = await prisma.order.findUnique({
            where: { id: "order-settle" },
        });
        expect(order2?.status).toBe("SETTLED");
    });
});
//# sourceMappingURL=settlement.test.js.map