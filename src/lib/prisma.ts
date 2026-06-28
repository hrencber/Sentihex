import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Neon PostgreSQL — driver adapter. Bağlantı dizesi DATABASE_URL'den okunur
// (Vercel'de env, lokalde .env). Serverless'te havuz yönetimi adapter tarafından
// yapılır; Neon'un "pooled" (-pooler) bağlantı dizesini kullanın.
const connectionString = process.env.DATABASE_URL;

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
