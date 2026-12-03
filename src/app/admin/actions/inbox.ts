'use server'

import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { messages, subscribers } from '@/db/schema'
import { logActivity } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import type { ActionResult } from './products'

export async function setMessageHandled(id: string, handled: boolean): Promise<ActionResult> {
  await requireUser(['admin', 'staff'])
  const [row] = await db.update(messages).set({ handled }).where(eq(messages.id, id)).returning({ id: messages.id })
  if (!row) return { ok: false, error: 'Message not found.' }
  return { ok: true, id, message: handled ? 'Marked as handled' : 'Moved back to inbox' }
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const [row] = await db.delete(messages).where(eq(messages.id, id)).returning({ name: messages.name })
  if (!row) return { ok: false, error: 'Message not found.' }
  await logActivity(user, 'deleted', 'message', id, `Deleted a message from ${row.name}`)
  return { ok: true, id, message: 'Message deleted' }
}

export async function deleteSubscriber(id: string): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const [row] = await db.delete(subscribers).where(eq(subscribers.id, id)).returning({ email: subscribers.email })
  if (!row) return { ok: false, error: 'Subscriber not found.' }
  await logActivity(user, 'deleted', 'subscriber', id, `Removed ${row.email} from the newsletter`)
  return { ok: true, id, message: 'Subscriber removed' }
}
