import { prisma } from "../lib/prisma.js";
import { recordOrder } from "../services/orderService.js";
describe("Concurrency stress", () => {
    it("should handle 100 concurrent orders", async () => {
        const promises = [];
        for (let i = 0; i < 100; i++) {
            promises.push(recordOrder(`order-${i}`, "10.00", "cust-1", `key-${i}`));
        }
        await Promise.all(promises);
        const count = await prisma.order.count();
        expect(count).toBe(100);
    });
});
//# sourceMappingURL=concurrency.test.js.map