import pg from 'pg'

const { Pool } = pg

// One Pool per server process. Cached on globalThis so dev reloads reuse it.
export function getPool() {
  if (!globalThis.__prismaPgPool) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) throw new Error('DATABASE_URL is not set')
    globalThis.__prismaPgPool = new Pool({ connectionString, max: 5 })
  }
  return globalThis.__prismaPgPool
}

export function query(text, params) {
  return getPool().query(text, params)
}
