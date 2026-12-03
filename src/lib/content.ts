import 'server-only'
import { cache } from 'react'
import { db } from '@/db'
import { contentBlocks } from '@/db/schema'
import {
  defaultAnnouncement,
  defaultFaq,
  defaultHero,
  defaultHome,
  defaultPages,
  defaultSettings,
  type AnnouncementContent,
  type FaqContent,
  type HeroContent,
  type HomeContent,
  type PageContent,
  type PageKey,
  type Settings,
} from './content-defaults'

type Json = Record<string, unknown>

function isPlainObject(value: unknown): value is Json {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

/** Deep-merges saved content over defaults. Arrays are replaced wholesale; mismatched types fall back to defaults. */
export function mergeDefaults<T>(defaults: T, override: unknown): T {
  if (override === undefined || override === null) return defaults
  if (isPlainObject(defaults)) {
    if (!isPlainObject(override)) return defaults
    const out: Json = { ...defaults }
    for (const [key, value] of Object.entries(override)) {
      out[key] = key in defaults ? mergeDefaults((defaults as Json)[key], value) : value
    }
    return out as T
  }
  if (Array.isArray(defaults)) return (Array.isArray(override) ? override : defaults) as T
  if (typeof override === typeof defaults) return override as T
  return defaults
}

const loadBlocks = cache(async (): Promise<Map<string, unknown>> => {
  try {
    const rows = await db.select({ key: contentBlocks.key, data: contentBlocks.data }).from(contentBlocks)
    return new Map(rows.map((row) => [row.key, row.data]))
  } catch (error) {
    console.error('[content] Falling back to defaults:', error)
    return new Map()
  }
})

export async function getSettings(): Promise<Settings> {
  return mergeDefaults(defaultSettings, (await loadBlocks()).get('settings'))
}

export async function getHero(): Promise<HeroContent> {
  return mergeDefaults(defaultHero, (await loadBlocks()).get('hero'))
}

export async function getAnnouncement(): Promise<AnnouncementContent> {
  return mergeDefaults(defaultAnnouncement, (await loadBlocks()).get('announcement'))
}

export async function getHomeContent(): Promise<HomeContent> {
  return mergeDefaults(defaultHome, (await loadBlocks()).get('home'))
}

export async function getFaq(): Promise<FaqContent> {
  return mergeDefaults(defaultFaq, (await loadBlocks()).get('page:faq'))
}

export async function getPage(key: PageKey): Promise<PageContent> {
  return mergeDefaults(defaultPages[key], (await loadBlocks()).get(`page:${key}`))
}
