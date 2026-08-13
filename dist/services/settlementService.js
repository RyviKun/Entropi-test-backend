import { prisma } from "../lib/prisma.js";
import { toDecimal } from "../lib/decimal.js";
export async function dailySettlement(date, idempotencyKey) {
    const start = new Date(`${date}T00:00:00Z`);
    const end = new Date(`${date}T23:59:59Z`);
    return prisma.$transaction(async (tx) => {
        // 1. Idempotency check
        const existing = await tx.eventLog.findUnique({
            where: { idempotencyKey },
        });
        if (existing)
            return existing;
        // 2. Find PAID orders not yet settled
        const orders = await tx.order.findMany({
            where: {
                status: "PAID",
                settledAt: null,
                createdAt: { gte: start, lte: end },
            },
        });
        // 3. Get next system version (for EventLog)
        const latestSystemEvent = await tx.eventLog.findFirst({
            where: { aggregateId: "SYSTEM" },
            orderBy: { version: "desc" },
        });
        const nextVersion = (latestSystemEvent?.version ?? 0) + 1;
        // 4. If no orders, still record a no-op event
        if (orders.length === 0) {
            return await tx.eventLog.create({
                data: {
                    aggregateId: "SYSTEM",
                    eventType: "SettlementProcessed",
                    payload: { date, ordersSettled: 0 },
                    version: nextVersion,
                    idempotencyKey,
                },
            });
        }
        // 5. Calculate total payout
        let totalPayout = toDecimal(0);
        for (const o of orders) {
            totalPayout = totalPayout.plus(toDecimal(o.payout));
        }
        // 6. 🚀 CRITICAL: Ensure SYSTEM order exists BEFORE ledger insert
        await tx.order.upsert({
            where: { id: "SYSTEM" },
            update: {},
            create: {
                id: "SYSTEM",
                customerId: "SYSTEM",
                amount: 0,
                fees: 0,
                payout: 0,
                status: "SETTLED",
                version: 0,
            },
        });
        // 7. Create Settlement event
        const event = await tx.eventLog.create({
            data: {
                aggregateId: "SYSTEM",
                eventType: "SettlementProcessed",
                payload: {
                    date,
                    ordersSettled: orders.length,
                    totalPayout: totalPayout.toString(),
                },
                version: nextVersion,
                idempotencyKey,
            },
        });
        // 8. Ledger entries – now the foreign key works!
        await tx.ledger.createMany({
            data: [
                {
                    orderId: "SYSTEM",
                    account: "payout",
                    debit: totalPayout.toNumber(),
                    credit: null,
                },
                {
                    orderId: "SYSTEM",
                    account: "payment",
                    debit: null,
                    credit: totalPayout.toNumber(),
                },
            ],
        });
        // 9. Mark individual orders as settled
        await tx.order.updateMany({
            where: { id: { in: orders.map((o) => o.id) } },
            data: { status: "SETTLED", settledAt: new Date() },
        });
        return event;
    });
}
//# sourceMappingURL=settlementService.js.map