'use server'

import { z } from 'zod'
import { logActivity } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { mailEnabled } from '@/lib/mail'
import { sendTestEmail } from '@/lib/notifications'
import type { ActionResult } from './products'

export async function sendTestEmailAction(to: string): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = z.email().max(200).safeParse(to.trim())
  if (!parsed.success) return { ok: false, error: 'Enter a valid email address.' }
  if (!mailEnabled()) return { ok: false, error: 'Email isn’t set up yet — add the SMTP settings in Hostinger first.' }
  const result = await sendTestEmail(parsed.data)
  if (!result.ok) return { ok: false, error: `The mail server refused: ${result.error ?? 'unknown error'}. Check SMTP_USER and SMTP_PASS.` }
  await logActivity(user, 'sent', 'email', null, `Sent a test email to ${parsed.data}`)
  return { ok: true, id: 'email', message: `Test email sent to ${parsed.data}` }
}
