import { randomUUID } from 'node:crypto'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import { normalizeEmail } from './identity.mjs'
import { resolveWiseDatabasePath } from './database-url.mjs'

export async function bootstrapInitialAdmin({ name, email, password, databaseUrl }) {
  const normalizedName = name.trim()
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedName || !normalizedEmail || password.length < 12) {
    throw new Error('Admin name, email, and a password of at least 12 characters are required.')
  }

  const databasePath = resolveWiseDatabasePath(databaseUrl)
  const passwordHash = await bcrypt.hash(password, 12)
  const db = new Database(databasePath)

  try {
    db.pragma('foreign_keys = ON')
    const createAdmin = db.transaction(() => {
      const state = db.prepare(
        'SELECT id, completedAt FROM "BootstrapState" WHERE id = ?',
      ).get('initial-admin')

      if (!state) throw new Error('Bootstrap state is missing; refusing to create an Admin.')
      if (state.completedAt !== null) throw new Error('Initial Admin bootstrap is already complete.')

      const completedAt = new Date().toISOString()
      const claim = db.prepare(
        'UPDATE "BootstrapState" SET "completedAt" = ? WHERE "id" = ? AND "completedAt" IS NULL',
      ).run(completedAt, 'initial-admin')
      if (claim.changes !== 1) {
        throw new Error('Initial Admin bootstrap is already claimed.')
      }

      const now = new Date().toISOString()
      db.prepare(`
        INSERT INTO "User" (
          "id", "email", "passwordHash", "name", "role", "active",
          "mustChangePassword", "createdAt", "updatedAt"
        ) VALUES (?, ?, ?, ?, 'admin', 1, 0, ?, ?)
      `).run(randomUUID(), normalizedEmail, passwordHash, normalizedName, now, now)
    })

    createAdmin.immediate()
  } finally {
    db.close()
  }
}
