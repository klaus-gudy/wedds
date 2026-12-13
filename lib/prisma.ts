import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. It is set in .claude/settings.json; outside Claude Code, export it yourself. Then run `npm run db:up`.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

declare global {
  var __weddsPrisma: PrismaClient | undefined;
}

/**
 * One client per server process. Dev hot-reloads re-run this module, so the
 * client is kept on globalThis to avoid opening a new pool each time.
 */
export const prisma: PrismaClient = globalThis.__weddsPrisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__weddsPrisma = prisma;
}
