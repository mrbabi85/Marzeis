import 'server-only'
import { del } from '@vercel/blob'

const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i

export const isBlobUrl = (url: string | null | undefined): url is string => !!url && BLOB_HOST.test(url)

/** Media may be a local seed asset (/seed/…) or a file in our Blob store — nothing else. */
export const isAllowedMediaUrl = (url: string) => url.startsWith('/') ? !url.startsWith('//') : BLOB_HOST.test(url)

/** Best-effort removal of blobs that are no longer referenced. */
export async function deleteBlobs(urls: (string | null | undefined)[]) {
  const targets = [...new Set(urls.filter(isBlobUrl))]
  if (!targets.length || !process.env.BLOB_READ_WRITE_TOKEN) return
  try {
    await del(targets)
  } catch (error) {
    console.error('[blob] delete failed', error)
  }
}
