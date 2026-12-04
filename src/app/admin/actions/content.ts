'use server'

import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db'
import { contentBlocks } from '@/db/schema'
import { logActivity, refreshStorefront } from '@/lib/activity'
import { requireUser } from '@/lib/auth'
import { isAllowedMediaUrl } from '@/lib/media-store'
import { PAGE_KEYS } from '@/lib/content-defaults'
import type { ActionResult } from './products'

const text = (max: number) => z.string().trim().max(max)
const href = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v.startsWith('/') || /^https:\/\//.test(v), 'Links must start with / or https://')
const link = z.object({ label: text(40).min(1), href })
const media = z.string().trim().max(1000).refine((v) => v === '' || isAllowedMediaUrl(v), 'Upload media to the store first')

const heroSchema = z.object({
  eyebrow: text(80),
  headline: text(140).min(1),
  subheadline: text(320),
  primaryCta: link,
  secondaryCta: link,
  mediaType: z.enum(['shader', 'image', 'video']),
  mediaUrl: media,
  posterUrl: media,
  featuredProductSlug: text(100),
})

const announcementSchema = z.object({
  enabled: z.boolean(),
  messages: z.array(text(160).min(1)).max(6),
})

const panel = z.object({ title: text(80).min(1), text: text(320), image: media, cta: link })

const homeSchema = z.object({
  featured: z.object({ eyebrow: text(60), title: text(120).min(1), subtitle: text(260) }),
  worlds: z.object({ bedding: panel, perfume: panel, chai: panel }),
  manifesto: z.object({ eyebrow: text(60), statement: text(400).min(1) }),
  scentLibrary: z.object({ eyebrow: text(60), title: text(120).min(1), text: text(300) }),
  materials: z.object({
    eyebrow: text(60),
    title: text(120).min(1),
    items: z.array(z.object({ name: text(60).min(1), spec: text(60), text: text(260), image: media })).max(6),
  }),
  story: z.object({ eyebrow: text(60), title: text(120).min(1), body: text(1200), image: media, cta: link }),
  promises: z.array(z.object({ title: text(60).min(1), text: text(200) })).max(6),
  newsletter: z.object({ title: text(80).min(1), text: text(260) }),
  marquee: z.array(text(40).min(1)).max(12),
})

const pageSchema = z.object({ title: text(120).min(1), intro: text(400), body: z.string().max(40000), seoDescription: text(200) })

const faqSchema = z.object({
  title: text(120).min(1),
  intro: text(400),
  items: z.array(z.object({ q: text(220).min(3), a: text(2400).min(3) })).max(50),
})

const settingsSchema = z.object({
  storeName: text(60).min(1),
  currency: z.enum(['NGN', 'USD', 'GHS', 'ZAR', 'KES']),
  whatsappNumber: z.string().trim().regex(/^\d{0,15}$/, 'Use digits only, with country code — e.g. 2348012345678'),
  whatsappGreeting: text(200),
  contactEmail: z.union([z.literal(''), z.email().max(200)]),
  contactPhone: text(40),
  address: text(200),
  businessHours: text(120),
  social: z.object({
    instagram: z.union([z.literal(''), z.url().max(300)]),
    tiktok: z.union([z.literal(''), z.url().max(300)]),
    facebook: z.union([z.literal(''), z.url().max(300)]),
    x: z.union([z.literal(''), z.url().max(300)]),
    pinterest: z.union([z.literal(''), z.url().max(300)]),
  }),
  delivery: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/),
        label: text(60).min(1),
        description: text(160),
        fee: z.number().int().min(0).max(100_000_000),
        eta: text(60),
        enabled: z.boolean(),
      }),
    )
    .min(1, 'Keep at least one delivery method')
    .max(8),
  freeShippingThreshold: z.number().int().min(0).max(10_000_000_000),
  lowStockThreshold: z.number().int().min(0).max(1000),
})

const SCHEMAS = {
  hero: heroSchema,
  announcement: announcementSchema,
  home: homeSchema,
  'page:faq': faqSchema,
  ...Object.fromEntries(PAGE_KEYS.map((k) => [`page:${k}`, pageSchema])),
} as Record<string, z.ZodType>

const LABELS: Record<string, string> = { hero: 'the hero', announcement: 'the announcement bar', home: 'homepage sections', 'page:faq': 'the FAQ' }

async function upsert(key: string, data: unknown, userId: string) {
  await db
    .insert(contentBlocks)
    .values({ key, data, updatedBy: userId, updatedAt: new Date() })
    .onConflictDoUpdate({ target: contentBlocks.key, set: { data, updatedBy: userId, updatedAt: new Date() } })
}

/** Content editable by the whole team: hero, announcement, homepage sections, pages and FAQ. */
export async function saveContent(key: string, data: unknown): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  const schema = SCHEMAS[key]
  if (!schema) return { ok: false, error: 'Unknown content block.' }
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue ? `${issue.path.join(' › ') || 'Field'}: ${issue.message}` : 'Please check the form.' }
  }
  await upsert(key, parsed.data, user.id)
  await logActivity(user, 'updated', 'content', key, `Updated ${LABELS[key] ?? `the ${key.replace('page:', '')} page`}`)
  refreshStorefront()
  return { ok: true, id: key, message: 'Published to the storefront' }
}

export async function resetContent(key: string): Promise<ActionResult> {
  const user = await requireUser(['admin', 'staff'])
  if (!SCHEMAS[key]) return { ok: false, error: 'Unknown content block.' }
  await db.delete(contentBlocks).where(eq(contentBlocks.key, key))
  await logActivity(user, 'updated', 'content', key, `Restored default ${LABELS[key] ?? key}`)
  refreshStorefront()
  return { ok: true, id: key, message: 'Restored to the original copy' }
}

/** Store-wide settings — administrators only. */
export async function saveSettings(data: unknown): Promise<ActionResult> {
  const user = await requireUser(['admin'])
  const parsed = settingsSchema.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue ? `${issue.path.join(' › ') || 'Field'}: ${issue.message}` : 'Please check the form.' }
  }
  const ids = parsed.data.delivery.map((d) => d.id)
  if (new Set(ids).size !== ids.length) return { ok: false, error: 'Each delivery method needs a unique ID.' }
  await upsert('settings', parsed.data, user.id)
  await logActivity(user, 'updated', 'settings', 'settings', 'Updated store settings')
  refreshStorefront()
  return { ok: true, id: 'settings', message: 'Settings saved' }
}
