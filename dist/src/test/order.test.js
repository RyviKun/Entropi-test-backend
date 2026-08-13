import { recordOrder } from "../services/orderService.js";
import { prisma } from "../lib/prisma.js";
import { VersionConflictError } from "../lib/errors.js";
describe("Order creation", () => {
    it("should create order, event, and ledger entries", async () => {
        const event = await recordOrder("order-1", "100.00", "cust-1", "key-1");
        expect(event.eventType).toBe("OrderCreated");
        const order = await prisma.order.findUnique({ where: { id: "order-1" } });
        expect(order?.amount.toNumber()).toBe(100); // ✅ Added .toNumber()
        expect(order?.status).toBe("PENDING_PAYMENT");
        const ledger = await prisma.ledger.findMany({
            where: { orderId: "order-1" },
        });
        expect(ledger).toHaveLength(2);
        // ✅ FIXED: Using aggregate instead of manual reduce
        const totals = await prisma.ledger.aggregate({
            where: { orderId: "order-1" },
            _sum: {
                debit: true,
                credit: true,
            },
        });
        const debits = totals._sum.debit?.toNumber() ?? 0;
        const credits = totals._sum.credit?.toNumber() ?? 0;
        expect(debits).toBe(credits);
    });
    it("should be idempotent", async () => {
        await recordOrder("order-1", "100.00", "cust-1", "key-1");
        const second = await recordOrder("order-1", "100.00", "cust-1", "key-1");
        expect(second.idempotencyKey).toBe("key-1");
        const count = await prisma.eventLog.count({
            where: { idempotencyKey: "key-1" },
        });
        expect(count).toBe(1);
    });
});
//# sourceMappingURL=order.test.js.map