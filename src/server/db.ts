import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const file = process.env.DATABASE_FILE ?? "papertrail.db";
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${file}` }) });
}

// Next.js reloads modules in development. Keeping the client on globalThis
// stops each reload from opening another connection.
const globals = globalThis as { prisma?: PrismaClient };
export const db = (globals.prisma ??= createClient());
