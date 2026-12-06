import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

// Same address as prisma.config.mjs. They must agree.
const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

// The "cable" that opens the SQLite file
const adapter = new PrismaBetterSqlite3({ url });

// ONE client for the whole app. Everyone imports this.
export const prisma = new PrismaClient({ adapter });