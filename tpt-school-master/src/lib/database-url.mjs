import { existsSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'

const projectRoot = realpathSync.native(process.cwd())
const approvedDatabasePath = resolve(projectRoot, 'wise-auth-v2.db')
const protectedDatabasePaths = [
  resolve(projectRoot, 'dev.db'),
  resolve(projectRoot, 'dev.backup.db'),
]

function canonicalPath(filePath) {
  if (existsSync(filePath)) {
    return realpathSync.native(filePath)
  }

  const parentPath = dirname(filePath)
  if (existsSync(parentPath)) {
    return resolve(realpathSync.native(parentPath), basename(filePath))
  }

  return filePath
}

function isWithin(directory, filePath) {
  const relativePath = relative(directory, filePath)
  return relativePath === '' || (!relativePath.startsWith(`..${sep}`) && relativePath !== '..' && !isAbsolute(relativePath))
}

export function resolveWiseDatabasePath(databaseUrl) {
  if (!databaseUrl) {
    throw new Error('WISE_DATABASE_URL is required; no database fallback is configured.')
  }

  if (!databaseUrl.startsWith('file:/')) {
    throw new Error('WISE_DATABASE_URL must be an absolute file: URL.')
  }

  let parsedUrl
  try {
    parsedUrl = new URL(databaseUrl)
  } catch {
    throw new Error('WISE_DATABASE_URL must be an absolute file: URL.')
  }

  if (
    parsedUrl.protocol !== 'file:' ||
    parsedUrl.hostname !== '' ||
    parsedUrl.username !== '' ||
    parsedUrl.password !== '' ||
    parsedUrl.search !== '' ||
    parsedUrl.hash !== ''
  ) {
    throw new Error('WISE_DATABASE_URL must be a local absolute file: URL.')
  }

  let decodedPath
  try {
    decodedPath = decodeURIComponent(parsedUrl.pathname)
  } catch {
    throw new Error('WISE_DATABASE_URL contains an invalid encoded path.')
  }

  if (!isAbsolute(decodedPath)) {
    throw new Error('WISE_DATABASE_URL must resolve to an absolute database path.')
  }

  const databasePath = resolve(decodedPath)
  const canonicalDatabasePath = canonicalPath(databasePath)
  const canonicalProtectedPaths = protectedDatabasePaths.map(canonicalPath)

  if (
    protectedDatabasePaths.includes(databasePath) ||
    canonicalProtectedPaths.includes(canonicalDatabasePath)
  ) {
    throw new Error('WISE_DATABASE_URL points to a protected legacy database.')
  }

  if (canonicalDatabasePath !== canonicalPath(approvedDatabasePath)) {
    const allowIsolatedTestDatabase =
      process.env.WISE_ALLOW_TEST_DATABASE === '1' &&
      isWithin(resolve(tmpdir()), canonicalDatabasePath) &&
      basename(canonicalDatabasePath).startsWith('wise-auth-v2-test-') &&
      basename(canonicalDatabasePath).endsWith('.db')

    if (!allowIsolatedTestDatabase) {
      throw new Error(`WISE_DATABASE_URL must point to ${approvedDatabasePath}.`)
    }
  }

  return canonicalDatabasePath
}
