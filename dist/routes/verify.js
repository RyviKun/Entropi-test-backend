import {} from "fastify";
import { verifyLedgerBalance } from "../services/ledgerService.js";
export default async function verifyRoutes(fastify) {
    fastify.get("/verify-ledger/:id", async (request, reply) => {
        const { id } = request.params;
        const result = await verifyLedgerBalance(id);
        return result;
    });
}
//# sourceMappingURL=verify.js.map