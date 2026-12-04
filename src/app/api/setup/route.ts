import { createHash, timingSafeEqual } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import { revalidatePath } from 'next/cache'
import { NextResponse, type NextRequest } from 'next/server'
import { classifyDbError } from '@/lib/diagnostics'
import { isRuntimeEnvKey, writeRuntimeEnv, type RuntimeEnvKey } from '@/lib/runtime-env'

export const dynamic = 'force-dynamic'

/**
 * Saves server settings (database, sign-in key, email, Paystack) without opening hPanel.
 * Used by `npm run server:config`, which reads them from the private .env.hostinger file.
 *
 * Only someone holding SETUP_TOKEN can call it. The token itself never leaves .env.hostinger;
 * this file holds only its SHA-256 hash, so publishing the code reveals nothing. To change it,
 * replace SETUP_TOKEN in .env.hostinger and put the new hash here.
 */
const SETUP_TOKEN_SHA256 = '2cc4a62ff6582100c3c1e1a516b5b07c875e78225c1b8945999716ca233f4e52'

const noStore = { 'Cache-Control': 'no-store' }
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers: noStore })

function authorised(request: NextRequest) {
  const header = request.headers.get('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!token) return false
  const given = createHash('sha256').update(token).digest()
  return timingSafeEqual(given, Buffer.from(SETUP_TOKEN_SHA256, 'hex'))
}

async function check(key: RuntimeEnvKey, value: string): Promise<string | null> {
  if (!value) return null // empty = remove the setting
  switch (key) {
    case 'DATABASE_URL': {
      if (!/^postgres(ql)?:\/\//.test(value)) return 'DATABASE_URL must start with postgresql://'
      try {
        await neon(value)`select 1`
        return null
      } catch (error) {
        return `the server could not use that DATABASE_URL: ${classifyDbError(error)}`
      }
    }
    case 'AUTH_SECRET':
      return value.length >= 32 ? null : 'AUTH_SECRET needs at least 32 random characters'
    case 'NEXT_PUBLIC_SITE_URL':
      return /^https:\/\/[^/\s]+$/.test(value) ? null : 'NEXT_PUBLIC_SITE_URL must look like https://marzeis.com (no trailing slash)'
    case 'PAYSTACK_SECRET_KEY':
      return /^sk_(live|test)_\w+$/.test(value) ? null : 'PAYSTACK_SECRET_KEY must start with sk_live_ or sk_test_'
    case 'SMTP_PORT':
      return /^\d{2,5}$/.test(value) ? null : 'SMTP_PORT must be a number such as 465'
    default:
      return null
  }
}

export async function POST(request: NextRequest) {
  if (!authorised(request)) {
    await new Promise((r) => setTimeout(r, 400))
    return fail(401, 'Not authorised: the setup token is missing or wrong.')
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return fail(400, 'Send the settings as JSON: { "set": { "KEY": "value" } }')
  }
  const set = (body as { set?: unknown })?.set
  if (!set || typeof set !== 'object' || Array.isArray(set)) return fail(400, 'Send the settings as JSON: { "set": { "KEY": "value" } }')

  const changes: Partial<Record<RuntimeEnvKey, string>> = {}
  for (const [key, raw] of Object.entries(set)) {
    if (!isRuntimeEnvKey(key)) return fail(400, `${key} is not a setting this endpoint manages.`)
    if (typeof raw !== 'string') return fail(400, `${key} must be a string.`)
    const value = raw.trim()
    if (/[\r\n]/.test(value)) return fail(400, `${key} cannot contain line breaks.`)
    const problem = await check(key, value)
    if (problem) return fail(400, problem)
    changes[key] = value
  }
  if (Object.keys(changes).length === 0) return fail(400, 'No settings were sent.')

  let result: ReturnType<typeof writeRuntimeEnv>
  try {
    result = writeRuntimeEnv(changes)
  } catch (error) {
    console.error('[setup] could not save settings', error)
    return fail(500, `The settings could not be saved on the server: ${error instanceof Error ? error.message : 'unknown error'}`)
  }

  // Pages rendered while the database was missing are empty; rebuild them on the next visit.
  revalidatePath('/', 'layout')

  return NextResponse.json({ ok: true, ...result }, { headers: noStore })
}
