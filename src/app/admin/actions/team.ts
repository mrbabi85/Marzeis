'use server'

import bcrypt from 'bcryptjs'
import { and, count, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { users } from '@/db/schema'
import { logActivity } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import type { ActionResult } from './products'

const password = z.string().min(10, 'Passwords need at least 10 characters').max(200)

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(200),
  role: z.enum(['admin', 'staff']),
  password,
})

async function activeAdminCount(excludeId?: string) {
  const [row] = await db
    .select({ n: count() })
    .from(users)
    .where(excludeId ? and(eq(users.role, 'admin'), eq(users.active, true), ne(users.id, excludeId)) : and(eq(users.role, 'admin'), eq(users.active, true)))
  return row?.n ?? 0
}

export async function createMember(payload: z.infer<typeof createSchema>): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = createSchema.safeParse({ ...payload, email: payload.email?.trim().toLowerCase() })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check the form.' }
  const input = parsed.data
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1)
  if (existing) return { ok: false, error: 'Someone on the team already uses this email.' }
  const [row] = await db
    .insert(users)
    .values({ name: input.name, email: input.email, role: input.role, passwordHash: await bcrypt.hash(input.password, 11) })
    .returning({ id: users.id })
  await logActivity(user, 'created', 'user', row.id, `Added ${input.name} as ${input.role}`)
  return { ok: true, id: row.id, message: `${input.name} can now sign in` }
}

const updateSchema = z.object({ id: z.uuid(), role: z.enum(['admin', 'staff']), active: z.boolean() })

export async function updateMember(payload: z.infer<typeof updateSchema>): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = updateSchema.safeParse(payload)
  if (!parsed.success) return { ok: false, error: 'Invalid request.' }
  const { id, role, active } = parsed.data
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!target) return { ok: false, error: 'Team member not found.' }
  if (id === user.id && (role !== 'admin' || !active)) return { ok: false, error: 'You can’t demote or deactivate yourself.' }
  if (target.role === 'admin' && target.active && (role !== 'admin' || !active) && (await activeAdminCount(id)) === 0) {
    return { ok: false, error: 'Keep at least one active administrator.' }
  }
  await db.update(users).set({ role, active, updatedAt: new Date() }).where(eq(users.id, id))
  await logActivity(user, 'updated', 'user', id, `${target.name}: ${role}${active ? '' : ', deactivated'}`)
  return { ok: true, id, message: 'Team member updated' }
}

export async function resetMemberPassword(id: string, next: string): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = password.safeParse(next)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid password.' }
  const [row] = await db
    .update(users)
    .set({ passwordHash: await bcrypt.hash(parsed.data, 11), updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning({ name: users.name })
  if (!row) return { ok: false, error: 'Team member not found.' }
  await logActivity(user, 'updated', 'user', id, `Reset password for ${row.name}`)
  return { ok: true, id, message: `Password reset — share it with ${row.name} privately` }
}

export async function removeMember(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  if (id === user.id) return { ok: false, error: 'You can’t remove your own account.' }
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!target) return { ok: false, error: 'Team member not found.' }
  if (target.role === 'admin' && target.active && (await activeAdminCount(id)) === 0) return { ok: false, error: 'Keep at least one active administrator.' }
  await db.delete(users).where(eq(users.id, id))
  await logActivity(user, 'deleted', 'user', id, `Removed ${target.name} from the team`)
  return { ok: true, id, message: `${target.name} has been removed` }
}
