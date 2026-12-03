import { NextResponse } from 'next/server'
import { count, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { discountCodes, products } from '@/db/schema'
import { mailEnabled } from '@/lib/mail'
import { storageStatus } from '@/lib/media-store'
import { paystackMode } from '@/lib/paystack'

export const dynamic = 'force-dynamic'

/** Postgres error codes worth naming; anything else is reported by code only. */
const DB_ERRORS: Record<string, string> = {
  '28P01': 'wrong database password',
  '3D000': 'database does not exist',
  '42P01': 'tables missing — run npm run db:push',
  '42703': 'columns missing — run npm run db:push',
}

function describe(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string }; name?: string }
  const code = e?.code ?? e?.cause?.code
  return code ? (DB_ERRORS[code] ?? code) : (e?.name ?? 'unreachable')
}

/**
 * Quick deploy check: https://marzeis.com/api/health. Reports only yes/no facts — never secrets,
 * paths or connection strings — so it is safe to leave public.
 */
export async function GET() {
  const env = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    AUTH_SECRET: Boolean(process.env.AUTH_SECRET),
    NEXT_PUBLIC_SITE_URL: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
    PAYSTACK_SECRET_KEY: Boolean(process.env.PAYSTACK_SECRET_KEY),
    SMTP: mailEnabled(),
    MEDIA_DIR: Boolean(process.env.MEDIA_DIR),
  }

  let database: Record<string, unknown>
  if (!env.DATABASE_URL) {
    database = { ok: false, error: 'DATABASE_URL missing' }
  } else {
    try {
      const started = Date.now()
      await db.execute(sql`select 1`)
      const [[published], schemaCheck] = await Promise.all([
        db.select({ n: count() }).from(products).where(eq(products.status, 'published')),
        db
          .select({ n: count() })
          .from(discountCodes)
          .then(() => 'current')
          .catch((error) => describe(error)),
      ])
      database = { ok: true, latencyMs: Date.now() - started, publishedProducts: published?.n ?? 0, schema: schemaCheck }
    } catch (error) {
      database = { ok: false, error: describe(error) }
    }
  }

  const media = await storageStatus()
  const body = {
    ok: database.ok === true && database.schema === 'current' && media.ok && env.AUTH_SECRET,
    database,
    media: media.ok ? { ok: true, since: media.since } : { ok: false, error: media.error },
    email: env.SMTP ? 'configured' : 'off',
    paystack: paystackMode(),
    env,
    node: process.version,
    time: new Date().toISOString(),
  }
  return NextResponse.json(body, { status: body.ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } })
}
