import { PrismaClient } from '@/generated/prisma/client'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { resolveWiseDatabasePath } from './database-url.mjs'
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

function createClient(): PrismaClient {
  const dbPath = resolveWiseDatabasePath(process.env.WISE_DATABASE_URL)

  const adapter = new PrismaBetterSqlite3({ url: dbPath })
  const PrismaClientWithAdapter = PrismaClient as unknown as new (options: { adapter: PrismaBetterSqlite3 }) => PrismaClient
  return new PrismaClientWithAdapter({ adapter })
}

export const db: PrismaClient =
  globalForPrisma.prisma ?? (globalForPrisma.prisma = createClient())

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}
