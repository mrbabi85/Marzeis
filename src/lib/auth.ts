import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { SignJWT, jwtVerify } from 'jose'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { users } from '@/db/schema'

export const SESSION_COOKIE = 'mz_session'
const MAX_AGE = 60 * 60 * 24 * 7

export type Role = 'admin' | 'staff'

export type SessionUser = {
  id: string
  name: string
  email: string
  role: Role
}

function secretKey() {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_SECRET must be set to a random string of at least 32 characters.')
  }
  return new TextEncoder().encode(secret)
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ role: user.role, name: user.name, email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey())

  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
}

async function readSessionSubject(): Promise<string | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

/**
 * Resolves the signed-in team member. The database is consulted on every request so that
 * removed or demoted staff lose access immediately, even with a still-valid cookie.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const id = await readSessionSubject()
  if (!id) return null
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active })
    .from(users)
    .where(eq(users.id, id))
    .limit(1)
  if (!user || !user.active) return null
  return { id: user.id, name: user.name, email: user.email, role: user.role }
})

/** Use in admin pages and server actions. Redirects when unauthorised. */
export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect('/admin/login')
  if (roles && !roles.includes(user.role)) redirect('/admin?denied=1')
  return user
}

export function can(user: Pick<SessionUser, 'role'>, capability: Capability) {
  return CAPABILITIES[user.role].includes(capability)
}

export type Capability =
  | 'products'
  | 'categories'
  | 'content'
  | 'journal'
  | 'orders'
  | 'team'
  | 'settings'
  | 'subscribers'
  | 'messages'

const CAPABILITIES: Record<Role, Capability[]> = {
  admin: ['products', 'categories', 'content', 'journal', 'orders', 'team', 'settings', 'subscribers', 'messages'],
  staff: ['products', 'categories', 'content', 'journal', 'messages'],
}
