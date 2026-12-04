import 'server-only'
import { db } from '@/db'
import { users } from '@/db/schema'

/**
 * Plain-English explanations for set-up problems, shown on the sign-in page and at /api/health.
 * They name the setting that is wrong but never echo its value.
 */

const HOSTINGER = 'Hostinger → Websites → marzeis.com → Node.js Web App → Environment variables'
const FIX = `run npm run server:config from the project folder, or add it in ${HOSTINGER} and redeploy`

export function authSecretProblem(): string | null {
  const secret = process.env.AUTH_SECRET
  if (!secret) return `AUTH_SECRET is not set. To fix it, ${FIX}.`
  if (secret.length < 32) return `AUTH_SECRET is too short — it needs at least 32 random characters. To fix it, ${FIX}.`
  return null
}

const PG_CODES: Record<string, string> = {
  '28P01': 'the database password in DATABASE_URL is wrong',
  '28000': 'the database user in DATABASE_URL is not allowed to sign in',
  '3D000': 'the database named in DATABASE_URL does not exist',
  '42P01': 'the database tables are missing — run npm run db:push',
  '42703': 'the database is missing new columns — run npm run db:push',
  '53300': 'the database has too many connections right now — try again in a minute',
  '57P01': 'the database restarted — try again',
}

function collect(error: unknown) {
  const seen = new Set<unknown>()
  const parts: { code?: string; message: string }[] = []
  let current: unknown = error
  while (current && typeof current === 'object' && !seen.has(current) && parts.length < 5) {
    seen.add(current)
    const e = current as { code?: unknown; message?: unknown; cause?: unknown; sourceError?: unknown }
    parts.push({ code: typeof e.code === 'string' ? e.code : undefined, message: typeof e.message === 'string' ? e.message : '' })
    current = e.cause ?? e.sourceError
  }
  return parts
}

/** Turns a database error into a short reason, without hosts, passwords or connection strings. */
export function describeDbError(error: unknown): string {
  if (!process.env.DATABASE_URL) return `DATABASE_URL is not set. To fix it, ${FIX}`
  return classifyDbError(error)
}

/** Like describeDbError, but for a connection string that isn't in use yet (see /api/setup). */
export function classifyDbError(error: unknown): string {
  const parts = collect(error)
  for (const p of parts) if (p.code && PG_CODES[p.code]) return PG_CODES[p.code]
  const text = parts.map((p) => `${p.code ?? ''} ${p.message}`).join(' ').toLowerCase()
  if (/password authentication failed/.test(text)) return PG_CODES['28P01']
  if (/does not exist/.test(text) && /relation|table/.test(text)) return PG_CODES['42P01']
  if (/does not exist/.test(text) && /column/.test(text)) return PG_CODES['42703']
  if (/endpoint.*(disabled|suspended)|project.*(suspended|disabled)|quota/.test(text))
    return 'the Neon database is paused or over its plan limit — open the Neon console to re-enable it'
  if (/enotfound|eai_again|getaddrinfo|invalid url|invalid connection string/.test(text))
    return 'the database address in DATABASE_URL is wrong (check it was copied in full, with no quotes or spaces)'
  if (/econnrefused|etimedout|econnreset|fetch failed|network|socket|timeout/.test(text))
    return 'the server could not connect to the database — check DATABASE_URL and that the Neon project is active'
  const code = parts.find((p) => p.code)?.code
  return code ? `database error ${code}` : 'the database could not be reached'
}

/** Quick read that proves the database is reachable and has the console's tables. */
export async function databaseProblem(): Promise<string | null> {
  if (!process.env.DATABASE_URL) return describeDbError(null)
  try {
    await db.select({ id: users.id }).from(users).limit(1)
    return null
  } catch (error) {
    console.error('[diagnostics] database check failed', error)
    return describeDbError(error)
  }
}

/** Everything that would stop staff signing in, in the order to fix it. */
export async function signInProblems(): Promise<string[]> {
  const problems: string[] = []
  const secret = authSecretProblem()
  if (secret) problems.push(secret)
  const database = await databaseProblem()
  if (database) problems.push(`Database: ${database}.`)
  return problems
}
