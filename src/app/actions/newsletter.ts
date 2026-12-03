'use server'

import { z } from 'zod'
import { db } from '@/db'
import { subscribers } from '@/db/schema'

export type NewsletterState = { ok: boolean; message: string } | null

const schema = z.object({
  email: z.email().max(200),
  source: z.string().max(40).default('footer'),
})

export async function subscribe(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  // Honeypot: bots fill every field.
  if (String(formData.get('company') ?? '').length > 0) return { ok: true, message: 'Welcome to the Atelier.' }

  const parsed = schema.safeParse({
    email: String(formData.get('email') ?? '').trim().toLowerCase(),
    source: String(formData.get('source') ?? 'footer'),
  })
  if (!parsed.success) return { ok: false, message: 'Please enter a valid email address.' }

  try {
    await db.insert(subscribers).values(parsed.data).onConflictDoNothing()
    return { ok: true, message: 'Welcome to the Atelier — our next letter is on its way to you.' }
  } catch (error) {
    console.error('[newsletter]', error)
    return { ok: false, message: 'Something went wrong. Please try again in a moment.' }
  }
}
