import {} from "fastify";
import { recordOrder } from "../services/orderService.js";
import { z } from "zod";
const orderSchema = z.object({
    orderId: z.string(),
    amount: z.string().regex(/^\d+(\.\d{1,4})?$/),
    customerId: z.string(),
    idempotencyKey: z.string().min(1),
});
export default async function orderRoutes(fastify) {
    fastify.post("/orders", async (request, reply) => {
        const { orderId, amount, customerId, idempotencyKey } = orderSchema.parse(request.body);
        const event = await recordOrder(orderId, amount, customerId, idempotencyKey);
        return reply.status(201).send(event);
    });
    fastify.get("/orders/:id", async (request, reply) => {
        const { id } = request.params;
        const order = await fastify.prisma.order.findUnique({
            where: { id },
            include: { ledgerEntries: true },
        });
        if (!order)
            return reply.status(404).send({ error: "Order not found" });
        return order;
    });
    fastify.get("/orders/:id/ledger", async (request, reply) => {
        const { id } = request.params;
        const entries = await fastify.prisma.ledger.findMany({
            where: { orderId: id },
            orderBy: { timestamp: "asc" },
        });
        return entries;
    });
}
//# sourceMappingURL=orders.js.map