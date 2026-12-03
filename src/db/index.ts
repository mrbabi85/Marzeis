import 'server-only'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema'

const url = process.env.DATABASE_URL

if (!url) {
  console.warn('[marzeis] DATABASE_URL is not set — database calls will fail.')
}

export const db = drizzle(neon(url ?? 'postgresql://invalid:invalid@localhost/invalid'), { schema })

export { schema }
