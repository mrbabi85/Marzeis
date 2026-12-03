'use server'

import bcrypt from 'bcryptjs'
import { eq, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { users } from '@/db/schema'
import { createSession, destroySession } from '@/lib/auth'
import { authSecretProblem, describeDbError } from '@/lib/diagnostics'

export type LoginState = { error: string; field?: 'email' | 'password' } | null

let dummyHash: string | null = null
const getDummyHash = async () => (dummyHash ??= await bcrypt.hash('marzeis-timing-equaliser', 10))

/* Failed-attempt limiter: 5 wrong passwords per email + address, then a 15-minute pause. */
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 5
const failures = new Map<string, { count: number; first: number }>()

function lockedFor(key: string) {
  const entry = failures.get(key)
  if (!entry) return 0
  const remaining = entry.first + WINDOW_MS - Date.now()
  if (remaining <= 0) {
    failures.delete(key)
    return 0
  }
  return entry.count >= MAX_FAILURES ? remaining : 0
}

function recordFailure(key: string) {
  const entry = failures.get(key)
  if (!entry || entry.first + WINDOW_MS < Date.now()) failures.set(key, { count: 1, first: Date.now() })
  else entry.count += 1
  if (failures.size > 5000) failures.clear()
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const next = String(formData.get('next') ?? '/admin')
  if (!email) return { error: 'Enter your email address.', field: 'email' }
  if (!password) return { error: 'Enter your password.', field: 'password' }

  const secretIssue = authSecretProblem()
  if (secretIssue) return { error: `Sign-in isn’t set up on this server: ${secretIssue}` }

  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const key = `${email}|${ip}`
  const wait = lockedFor(key)
  if (wait) return { error: `Too many wrong passwords. Try again in ${Math.ceil(wait / 60000)} minute${wait > 60000 ? 's' : ''}, or reset the password with npm run admin:password.` }

  let user: typeof users.$inferSelect | undefined
  try {
    ;[user] = await db.select().from(users).where(eq(sql`lower(${users.email})`, email)).limit(1)
  } catch (error) {
    console.error('[login] database lookup failed', error)
    return { error: `We couldn’t check your details because ${describeDbError(error)}.` }
  }

  // Always run a bcrypt comparison so response time is the same whether or not the email exists.
  const valid = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()))
  if (!user) {
    recordFailure(key)
    return { error: 'There’s no console account with that email. Check the spelling, or ask an administrator to invite you.', field: 'email' }
  }
  if (!valid) {
    recordFailure(key)
    const left = MAX_FAILURES - (failures.get(key)?.count ?? 0)
    if (left <= 0) return { error: 'That password is incorrect, and that was the last try — sign-in is paused for 15 minutes. Reset the password with npm run admin:password if you’ve forgotten it.', field: 'password' }
    return {
      error: `That password is incorrect.${left > 0 && left < 3 ? ` ${left} attempt${left === 1 ? '' : 's'} left before a 15-minute pause.` : ''}`,
      field: 'password',
    }
  }
  if (!user.active) return { error: 'This account has been switched off. Ask an administrator to turn it back on from the Team page.' }

  failures.delete(key)
  try {
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id))
    await createSession({ id: user.id, name: user.name, email: user.email, role: user.role })
  } catch (error) {
    console.error('[login] could not start session', error)
    return { error: `Your password is correct, but the session couldn’t be started: ${error instanceof Error && /AUTH_SECRET/.test(error.message) ? authSecretProblem() : describeDbError(error)}.` }
  }
  redirect(next.startsWith('/admin') && !next.startsWith('/admin/login') ? next : '/admin')
}

export async function logout() {
  await destroySession()
  redirect('/admin/login')
}
