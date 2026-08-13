import { prisma } from "../lib/prisma.js";
import { toDecimal } from "../lib/decimal.js";
import { VersionConflictError, IdempotencyKeyError } from "../lib/errors.js";
export async function recordOrder(orderId, amount, customerId, idempotencyKey) {
    const decimalAmount = toDecimal(amount);
    return prisma.$transaction(async (tx) => {
        // 1. Idempotency check
        const existing = await tx.eventLog.findUnique({
            where: { idempotencyKey },
        });
        if (existing)
            return existing;
        // 2. Get current order version (or assume new)
        let order = await tx.order.findUnique({ where: { id: orderId } });
        const nextVersion = (order?.version ?? 0) + 1;
        // 3. UPSERT the Order FIRST – so the Ledger foreign key works
        await tx.order.upsert({
            where: { id: orderId },
            update: {
                amount: decimalAmount.toNumber(),
                customerId,
                // version will be updated later
            },
            create: {
                id: orderId,
                customerId,
                amount: decimalAmount.toNumber(),
                fees: 0,
                payout: 0,
                status: "PENDING_PAYMENT",
                version: 0, // placeholder, will update after event
            },
        });
        // 4. Create EventLog
        const event = await tx.eventLog.create({
            data: {
                aggregateId: orderId,
                eventType: "OrderCreated",
                payload: { amount: decimalAmount.toString(), customerId },
                version: nextVersion,
                idempotencyKey,
            },
        });
        // 5. Create Ledger entries – now orderId exists
        await tx.ledger.createMany({
            data: [
                {
                    orderId,
                    account: "order_balance",
                    debit: decimalAmount.toNumber(),
                    credit: null,
                },
                {
                    orderId,
                    account: "payment",
                    debit: null,
                    credit: decimalAmount.toNumber(),
                },
            ],
        });
        // 6. Update Order with the correct version and status
        await tx.order.update({
            where: { id: orderId },
            data: {
                version: nextVersion,
                status: "PENDING_PAYMENT",
            },
        });
        return event;
    });
}
//# sourceMappingURL=orderService.js.map