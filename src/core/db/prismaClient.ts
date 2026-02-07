// src/core/db/prismaClient.ts
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL env değişkeni tanımlı değil.");
}

// Node-postgres pool
const pool = new Pool({
  connectionString,
});

// Prisma 7: adapter ile kurulum
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
});

export default prisma;
export { prisma };
