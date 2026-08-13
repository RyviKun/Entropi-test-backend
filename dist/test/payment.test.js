import { recordPayment } from "../services/paymentService.js";
import { recordOrder } from "../services/orderService.js";
import { prisma } from "../lib/prisma.js";
describe("Payment processing", () => {
    beforeEach(async () => {
        await recordOrder("order-1", "100.00", "cust-1", "order-key");
    });
    it("should process payment and update ledger", async () => {
        await recordPayment("order-1", "100.00", "cust-1", "pay-key");
        const order = await prisma.order.findUnique({ where: { id: "order-1" } });
        expect(order?.status).toBe("PAID");
        expect(order?.fees.toNumber()).toBe(3);
        expect(order?.payout.toNumber()).toBe(97);
        const ledger = await prisma.ledger.findMany({
            where: { orderId: "order-1" },
        });
        // 2 (order) + 2 (payment) + 2 (fee) = 6 entries
        expect(ledger).toHaveLength(6);
    });
    it("should be idempotent", async () => {
        await recordPayment("order-1", "100.00", "cust-1", "pay-key");
        const second = await recordPayment("order-1", "100.00", "cust-1", "pay-key");
        expect(second.idempotencyKey).toBe("pay-key");
    });
});
//# sourceMappingURL=payment.test.js.map