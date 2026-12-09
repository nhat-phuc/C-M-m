
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// Ưu tiên kết nối Neon pooled trên Vercel.
const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.CO_MEM_DATABASE_URL_POOLED ||
  process.env.CO_MEM_DATABASE_URL ||
  process.env.CO_MEM_PRISMA_DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Thiếu biến kết nối cơ sở dữ liệu.");
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
