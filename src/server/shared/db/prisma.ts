import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prismaClient?: PrismaClient;
  sqliteWalInitialized?: boolean;
};

export const prisma: PrismaClient =
  globalForPrisma.prismaClient ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaClient = prisma;
}

export async function ensureSqliteWal(): Promise<void> {
  if (globalForPrisma.sqliteWalInitialized) {
    return;
  }
  await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
  await prisma.$queryRawUnsafe("PRAGMA synchronous = NORMAL;");
  globalForPrisma.sqliteWalInitialized = true;
}
