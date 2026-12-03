'use server'

import bcrypt from 'bcryptjs'
import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { users } from '@/db/schema'
import { logActivity } from '@/lib/activity'
import { createSession, requireUser } from '@/lib/auth'
import type { ActionResult } from './products'

const profileSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.email().max(200) })

export async function updateProfile(payload: z.infer<typeof profileSchema>): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = profileSchema.safeParse({ ...payload, email: payload.email?.trim().toLowerCase() })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const [clash] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, parsed.data.email), ne(users.id, user.id)))
    .limit(1)
  if (clash) return { ok: false, error: 'That email is already in use.' }
  await db.update(users).set({ ...parsed.data, updatedAt: new Date() }).where(eq(users.id, user.id))
  await createSession({ ...user, ...parsed.data })
  await logActivity({ ...user, ...parsed.data }, 'updated', 'user', user.id, 'Updated their profile')
  return { ok: true, id: user.id, message: 'Profile updated' }
}

const passwordSchema = z.object({ current: z.string().min(1), next: z.string().min(10, 'Use at least 10 characters').max(200) })

export async function changePassword(payload: z.infer<typeof passwordSchema>): Promise<ActionResult> {
  const user = await requireUser()
  const parsed = passwordSchema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1)
  if (!row || !(await bcrypt.compare(parsed.data.current, row.hash))) return { ok: false, error: 'Your current password is incorrect.' }
  await db
    .update(users)
    .set({ passwordHash: await bcrypt.hash(parsed.data.next, 11), updatedAt: new Date() })
    .where(eq(users.id, user.id))
  await logActivity(user, 'updated', 'user', user.id, 'Changed their password')
  return { ok: true, id: user.id, message: 'Password changed' }
}
