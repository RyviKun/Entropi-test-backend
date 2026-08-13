import {} from "fastify";
import { dailySettlement } from "../services/settlementService.js";
import { z } from "zod";
const settleSchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    idempotencyKey: z.string().min(1),
});
export default async function settlementRoutes(fastify) {
    fastify.post("/settle", async (request, reply) => {
        const { date, idempotencyKey } = settleSchema.parse(request.body);
        const event = await dailySettlement(date, idempotencyKey);
        return reply.status(200).send(event);
    });
}
//# sourceMappingURL=settlement.js.map