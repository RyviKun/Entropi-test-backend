import { prisma } from "../lib/prisma.js";
import { toDecimal } from "../lib/decimal.js";
import { LedgerImbalanceError } from "../lib/errors.js";
export async function verifyLedgerBalance(orderId) {
    const result = await prisma.ledger.groupBy({
        by: ["account"],
        where: { orderId },
        _sum: {
            debit: true,
            credit: true,
        },
    });
    let totalDebits = toDecimal(0);
    let totalCredits = toDecimal(0);
    for (const row of result) {
        totalDebits = totalDebits.plus(row._sum.debit ?? 0);
        totalCredits = totalCredits.plus(row._sum.credit ?? 0);
    }
    const balanced = totalDebits.equals(totalCredits);
    if (!balanced) {
        throw new LedgerImbalanceError(`Ledger imbalance for order ${orderId}: debits=${totalDebits.toString()}, credits=${totalCredits.toString()}`);
    }
    return {
        balanced,
        totalDebits: totalDebits.toString(),
        totalCredits: totalCredits.toString(),
    };
}
//# sourceMappingURL=ledgerService.js.map