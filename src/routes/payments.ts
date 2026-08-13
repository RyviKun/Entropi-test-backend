import { type FastifyInstance } from "fastify";
import { recordPayment } from "../services/paymentService.js";
import { z } from "zod";

const paySchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,4})?$/),
  customerId: z.string(),
  idempotencyKey: z.string().min(1),
});

export default async function paymentRoutes(fastify: FastifyInstance) {
  fastify.post("/orders/:id/pay", async (request, reply) => {
    const { id } = request.params as { id: string };
    const { amount, customerId, idempotencyKey } = paySchema.parse(
      request.body,
    );
    const result = await recordPayment(id, amount, customerId, idempotencyKey);
    return reply.status(200).send(result);
  });
}
