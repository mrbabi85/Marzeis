import 'server-only'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

const PLACEHOLDER = 'postgresql://invalid:invalid@localhost/invalid'
const connect = (url: string) => drizzle(neon(url), { schema })
type Database = ReturnType<typeof connect>

let current: { url: string; db: Database } | undefined

/**
 * The client is made on first use, and made again if DATABASE_URL changes. The setting can arrive
 * while the server is running (see /api/setup), so it is never captured when this module loads.
 */
function client(): Database {
  const url = process.env.DATABASE_URL || PLACEHOLDER
  if (current?.url !== url) {
    if (url === PLACEHOLDER) console.warn('[marzeis] DATABASE_URL is not set — database calls will fail.')
    current = { url, db: connect(url) }
  }
  return current.db
}

export const db = new Proxy({} as Database, {
  get(_target, prop) {
    const real = client()
    const value = Reflect.get(real, prop, real)
    return typeof value === 'function' ? value.bind(real) : value
  },
})

export { schema }
