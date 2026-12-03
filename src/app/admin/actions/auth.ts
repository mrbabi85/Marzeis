'use server'

import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { users } from '@/db/schema'
import { createSession, destroySession } from '@/lib/auth'

export type LoginState = { error: string } | null

let dummyHash: string | null = null
const getDummyHash = async () => (dummyHash ??= await bcrypt.hash('marzeis-timing-equaliser', 10))

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const next = String(formData.get('next') ?? '/admin')
  if (!email || !password) return { error: 'Enter your email and password.' }

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  // Always run a bcrypt comparison so response time doesn't reveal whether the email exists.
  const valid = await bcrypt.compare(password, user?.passwordHash ?? (await getDummyHash()))
  if (!user || !valid || !user.active) {
    await new Promise((r) => setTimeout(r, 300))
    return { error: user && !user.active ? 'This account has been deactivated.' : 'Those details don’t match our records.' }
  }

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id))
  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role })
  redirect(next.startsWith('/admin') && !next.startsWith('/admin/login') ? next : '/admin')
}

export async function logout() {
  await destroySession()
  redirect('/admin/login')
}
