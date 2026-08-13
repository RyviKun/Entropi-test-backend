// src/test/ledger.test.ts
import { describe, it, expect } from "@jest/globals";
import { recordOrder } from "../services/orderService.js";
import { recordPayment } from "../services/paymentService.js";
import { verifyLedgerBalance } from "../services/ledgerService.js";
import { prisma } from "../lib/prisma.js";
import { LedgerImbalanceError } from "../lib/errors.js";
describe("Ledger & Financial Rules", () => {
    it("should verify ledger balance (sum debits = sum credits)", async () => {
        await recordOrder("order-ledger", "100.00", "cust-1", "key-ledger-1");
        await recordPayment("order-ledger", "100.00", "cust-1", "key-ledger-2");
        const result = await verifyLedgerBalance("order-ledger");
        expect(result.balanced).toBe(true);
        expect(result.totalDebits).toBe("203");
        expect(result.totalCredits).toBe("203");
    });
    it("should handle Decimal precision correctly (edge cases)", async () => {
        // 1. Small amount: 1 USD
        await recordOrder("order-prec-1", "1.00", "cust-1", "key-prec-1");
        await recordPayment("order-prec-1", "1.00", "cust-1", "key-prec-2");
        const order1 = await prisma.order.findUnique({
            where: { id: "order-prec-1" },
        });
        expect(order1?.fees.toNumber()).toBe(0.03); // 1 * 0.03 = 0.03 (exact)
        // 2. Large amount: 999,999.99 USD
        await recordOrder("order-prec-2", "999999.99", "cust-1", "key-prec-3");
        await recordPayment("order-prec-2", "999999.99", "cust-1", "key-prec-4");
        const order2 = await prisma.order.findUnique({
            where: { id: "order-prec-2" },
        });
        expect(order2?.fees.toNumber()).toBe(29999.9997); // 999999.99 * 0.03
        // 3. 10 * 0.03 = 0.30 (no floating point error)
        await recordOrder("order-prec-3", "10.00", "cust-1", "key-prec-5");
        await recordPayment("order-prec-3", "10.00", "cust-1", "key-prec-6");
        const order3 = await prisma.order.findUnique({
            where: { id: "order-prec-3" },
        });
        expect(order3?.fees.toNumber()).toBe(0.3); // NOT 0.30000000000000004
    });
    it("should reject invalid transition (cannot pay already paid order)", async () => {
        await recordOrder("order-invalid", "100.00", "cust-1", "key-invalid-1");
        await recordPayment("order-invalid", "100.00", "cust-1", "key-invalid-2");
        // Try to pay again
        await expect(recordPayment("order-invalid", "100.00", "cust-1", "key-invalid-3")).rejects.toThrow("Order already paid or settled");
    });
    it("should maintain projection consistency (Order table matches Ledger)", async () => {
        await recordOrder("order-proj", "100.00", "cust-1", "key-proj-1");
        await recordPayment("order-proj", "100.00", "cust-1", "key-proj-2");
        // Fetch order projection
        const order = await prisma.order.findUnique({
            where: { id: "order-proj" },
        });
        // Fetch ledger sums
        const totals = await prisma.ledger.aggregate({
            where: { orderId: "order-proj" },
            _sum: { debit: true, credit: true },
        });
        // Total debits = 100 (order_balance) + 100 (payment) + 3 (fees) = 203
        // Total credits = 100 (pending) + 100 (order_balance) + 3 (payment) = 203
        // Both sums equal, and order.amount = 100, order.fees = 3, order.payout = 97
        expect(order?.amount.toNumber()).toBe(100);
        expect(order?.fees.toNumber()).toBe(3);
        expect(order?.payout.toNumber()).toBe(97);
        expect(totals._sum.debit?.toNumber()).toBe(203);
        expect(totals._sum.credit?.toNumber()).toBe(203);
    });
});
//# sourceMappingURL=ledger.test.js.map