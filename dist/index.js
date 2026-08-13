import "dotenv/config";
import cors from "@fastify/cors";
import fastify from "fastify";
import { Prisma } from "@prisma/client"; // ✅ Imported
import { prisma } from "./lib/prisma.js";
import orderRoutes from "./routes/orders.js";
import paymentRoutes from "./routes/payments.js";
import settlementRoutes from "./routes/settlement.js";
import verifyRoutes from "./routes/verify.js";
import { VersionConflictError, LedgerImbalanceError } from "./lib/errors.js";
const server = fastify({
    logger: process.env.NODE_ENV === "production" ? true : { level: "info" },
});
await server.register(cors, {
    origin: true,
    credentials: true,
});
// Decorate request with prisma
server.decorate("prisma", prisma);
// Register routes
await server.register(orderRoutes);
await server.register(paymentRoutes);
await server.register(settlementRoutes);
await server.register(verifyRoutes);
// Global error handler (FIXED)
server.setErrorHandler((error, request, reply) => {
    // 1. Custom business errors
    if (error instanceof VersionConflictError) {
        return reply.status(409).send({ error: error.message });
    }
    if (error instanceof LedgerImbalanceError) {
        return reply.status(422).send({ error: error.message });
    }
    // 2. Prisma errors (type-safe)
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
            const target = error.meta?.target;
            if (target?.includes("idempotencyKey")) {
                return reply
                    .status(409)
                    .send({ error: "Idempotency key already used" });
            }
            if (target?.includes("aggregated_id") || target?.includes("version")) {
                return reply
                    .status(409)
                    .send({ error: "Version conflict: duplicate event" });
            }
        }
    }
    // 3. Catch-all
    server.log.error(error);
    return reply.status(500).send({ error: "Internal server error" });
});
const start = async () => {
    try {
        console.log(server.printRoutes());
        await server.listen({
            port: Number(process.env.PORT) || 8080,
            host: "0.0.0.0",
        });
        console.log("🚀 Server ready at port", process.env.PORT || 8080);
    }
    catch (err) {
        server.log.error(err);
        process.exit(1);
    }
};
start();
//# sourceMappingURL=index.js.map