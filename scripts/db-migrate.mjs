// Applies db/migrations/*.sql in name order.
// Usage: node --env-file=.env scripts/db-migrate.mjs
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPool } from '../server/db.js'

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db', 'migrations')

const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort()
const pool = getPool()

try {
  for (const file of files) {
    await pool.query(await readFile(path.join(migrationsDir, file), 'utf8'))
    console.log(`applied ${file}`)
  }
} finally {
  await pool.end()
  delete globalThis.__prismaPgPool
}
