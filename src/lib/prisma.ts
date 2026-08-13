import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

// Ensure we have a connection string
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined in environment");
}

// Create a single pool instance.
// The `max` setting limits simultaneous connections. 10 is safe for tests.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

const adapter = new PrismaPg(pool);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pool: Pool | undefined;
};

// Store the pool globally so we can close it later
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.pool = pool;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// 🚀 IMPORTANT: Helper to close connections (used in tests)
export async function closePrisma() {
  await prisma.$disconnect();
  // End the underlying pg pool to prevent "too many clients" on exit
  if (globalForPrisma.pool) {
    await globalForPrisma.pool.end();
  }
}
