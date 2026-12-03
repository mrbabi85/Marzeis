import 'server-only'
import { revalidatePath } from 'next/cache'
import { db } from '@/db'
import { activity } from '@/db/schema'
import type { SessionUser } from './auth'

/** Audit trail: who changed what, shown on the dashboard. Never blocks the action it records. */
export async function logActivity(user: SessionUser, action: string, entity: string, entityId: string | null, summary: string) {
  try {
    await db.insert(activity).values({ userId: user.id, userName: user.name, action, entity, entityId, summary })
  } catch (error) {
    console.error('[activity]', error)
  }
}

/** Invalidates every cached storefront page so edits appear on the next visit. */
export function refreshStorefront() {
  revalidatePath('/', 'layout')
}
