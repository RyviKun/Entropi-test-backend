import { prisma } from "../lib/prisma.js";
import { toDecimal } from "../lib/decimal.js";
import { processPayment } from "./stripeMock.js";
import { VersionConflictError } from "../lib/errors.js";
export async function recordPayment(orderId, amount, customerId, idempotencyKey) {
    const decimalAmount = toDecimal(amount);
    return prisma.$transaction(async (tx) => {
        // 1. Idempotency
        const existing = await tx.eventLog.findUnique({
            where: { idempotencyKey },
        });
        if (existing)
            return existing;
        // 2. Lock the order row for update
        const order = await tx.order.findUnique({
            where: { id: orderId },
        });
        if (!order)
            throw new Error("Order not found");
        if (order.status === "PAID" || order.status === "SETTLED") {
            throw new Error("Order already paid or settled");
        }
        // 3. Call Stripe mock
        const charge = await processPayment(orderId, amount, customerId);
        // 4. Calculate next version
        const nextVersion = order.version + 1;
        try {
            // 5. Create EventLog (PaymentConfirmed)
            const event = await tx.eventLog.create({
                data: {
                    aggregateId: orderId,
                    eventType: "PaymentConfirmed",
                    payload: {
                        amount: decimalAmount.toString(),
                        chargeId: charge.chargeId,
                    },
                    version: nextVersion,
                    idempotencyKey,
                },
            });
            // 6. Ledger: DEBIT payment, CREDIT order_balance
            await tx.ledger.createMany({
                data: [
                    {
                        orderId,
                        account: "payment",
                        debit: decimalAmount.toNumber(),
                        credit: null,
                    },
                    {
                        orderId,
                        account: "order_balance",
                        debit: null,
                        credit: decimalAmount.toNumber(),
                    },
                ],
            });
            // 7. Calculate fee (3%) – also in same transaction
            const fee = decimalAmount.times(0.03);
            const feeEvent = await tx.eventLog.create({
                data: {
                    aggregateId: orderId,
                    eventType: "FeeCalculated",
                    payload: { feeAmount: fee.toString() },
                    version: nextVersion + 1,
                    idempotencyKey: `${idempotencyKey}_fee`, // separate key to avoid collision
                },
            });
            await tx.ledger.createMany({
                data: [
                    {
                        orderId,
                        account: "fees",
                        debit: fee.toNumber(),
                        credit: null,
                    },
                    {
                        orderId,
                        account: "payment",
                        debit: null,
                        credit: fee.toNumber(),
                    },
                ],
            });
            // 8. Update Order projection
            const payout = decimalAmount.minus(fee);
            await tx.order.update({
                where: { id: orderId },
                data: {
                    fees: fee.toNumber(),
                    payout: payout.toNumber(),
                    status: "PAID",
                    version: nextVersion + 1,
                },
            });
            return event;
        }
        catch (error) {
            if (error.code === "P2002") {
                throw new VersionConflictError();
            }
            throw error;
        }
    });
}
//# sourceMappingURL=paymentService.js.map