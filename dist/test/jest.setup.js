import "dotenv/config"; // 👈 CRITICAL: Loads .env for Jest
import { prisma, closePrisma } from "../lib/prisma.js";
beforeAll(async () => {
    await prisma.$connect();
});
afterEach(async () => {
    // Clean up in reverse order to avoid foreign key violations
    await prisma.ledger.deleteMany();
    await prisma.eventLog.deleteMany();
    await prisma.order.deleteMany();
});
afterAll(async () => {
    // 🚀 CRITICAL: Close the pool to prevent "too many clients"
    await closePrisma();
});
//# sourceMappingURL=jest.setup.js.map