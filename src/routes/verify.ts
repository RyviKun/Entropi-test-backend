import { type FastifyInstance } from "fastify";
import { verifyLedgerBalance } from "../services/ledgerService.js";

export default async function verifyRoutes(fastify: FastifyInstance) {
  fastify.get("/verify-ledger/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const result = await verifyLedgerBalance(id);
    return result;
  });
}
