'use server'

import { after } from 'next/server'
import { z } from 'zod'
import { db } from '@/db'
import { messages } from '@/db/schema'
import { notifyContactMessage } from '@/lib/notifications'

export type ContactState = { ok: boolean; message: string } | null

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10).max(4000),
})

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (String(formData.get('company') ?? '').length > 0) return { ok: true, message: 'Thank you — we will be in touch shortly.' }

  const parsed = schema.safeParse({
    name: formData.get('name'),
    email: String(formData.get('email') ?? '').trim().toLowerCase(),
    phone: formData.get('phone') || undefined,
    subject: formData.get('subject') || undefined,
    message: formData.get('message'),
  })
  if (!parsed.success) {
    return { ok: false, message: 'Please add your name, a valid email and a message of at least a few words.' }
  }

  try {
    const [saved] = await db
      .insert(messages)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        subject: parsed.data.subject ?? '',
        message: parsed.data.message,
      })
      .returning()
    if (saved) after(() => notifyContactMessage(saved))
    return { ok: true, message: 'Thank you — your message has reached the atelier. We reply within one business day.' }
  } catch (error) {
    console.error('[contact]', error)
    return { ok: false, message: 'We could not send your message just now. Please try again or reach us on WhatsApp.' }
  }
}
