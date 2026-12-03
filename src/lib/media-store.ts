import 'server-only'
import { randomBytes } from 'node:crypto'
import { mkdir, open, readdir, readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

/**
 * Uploaded photos and videos live on the server's disk, OUTSIDE the deployed app folder:
 * Hostinger replaces the app folder (public_html / hbuilds) on every deploy, so anything written
 * there would vanish. Set MEDIA_DIR to choose the folder; by default it is ~/marzeis-media.
 * Files are served by app/media/[...path]/route.ts at /media/<folder>/<yyyy-mm>/<name>.
 */
export function mediaRoot() {
  const configured = process.env.MEDIA_DIR?.trim()
  if (configured) return path.resolve(configured)
  return process.env.NODE_ENV === 'production' ? path.join(os.homedir(), 'marzeis-media') : path.join(process.cwd(), '.media')
}

export const MEDIA_PREFIX = '/media/'
export const MEDIA_FOLDERS = ['products', 'content', 'journal', 'categories'] as const
export type MediaFolder = (typeof MEDIA_FOLDERS)[number]

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024
export const MAX_VIDEO_BYTES = 250 * 1024 * 1024
/** Uploads arrive in pieces this size or smaller, so no proxy body limit is ever hit. */
export const MAX_CHUNK_BYTES = 8 * 1024 * 1024

const INCOMING = '.incoming'
const MARKER = '.marzeis-storage.json'

export const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
}

/** Media may be a bundled asset (/seed/…) or an uploaded file (/media/…). Nothing off-site. */
export const isAllowedMediaUrl = (url: string) => url.startsWith('/') && !url.startsWith('//') && !url.includes('..')

const isUploadedUrl = (url: string | null | undefined): url is string => !!url && url.startsWith(MEDIA_PREFIX)

/** Resolves a /media/… URL (or its path segments) to a file inside the media root, or null if it escapes it. */
export function resolveMediaPath(segments: string[]) {
  if (!segments.length || segments.some((s) => !s || s.startsWith('.') || s.includes('/') || s.includes('\\'))) return null
  const root = mediaRoot()
  const full = path.resolve(root, ...segments)
  return full.startsWith(root + path.sep) ? full : null
}

/** Best-effort removal of uploaded files that are no longer referenced. Bundled /seed/ assets are never touched. */
export async function deleteMedia(urls: (string | null | undefined)[]) {
  for (const url of new Set(urls.filter(isUploadedUrl))) {
    const file = resolveMediaPath(url.slice(MEDIA_PREFIX.length).split('/'))
    if (!file) continue
    try {
      await unlink(file)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error('[media] delete failed', url, error)
    }
  }
}

/* ───────────── Chunked uploads ───────────── */

type UploadMeta = { folder: MediaFolder; base: string; size: number; kind: 'image' | 'video'; userId: string; createdAt: number }

const incomingDir = () => path.join(mediaRoot(), INCOMING)
const isUploadId = (id: string) => /^[a-f0-9]{32}$/.test(id)
const partFile = (id: string) => path.join(incomingDir(), `${id}.part`)
const metaFile = (id: string) => path.join(incomingDir(), `${id}.json`)

export class UploadError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

function slugBase(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/, '')
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'media'
  )
}

export async function startUpload(input: { folder: string; name: string; type: string; size: number; userId: string }) {
  if (!(MEDIA_FOLDERS as readonly string[]).includes(input.folder)) throw new UploadError('Invalid upload location.')
  const kind = input.type.startsWith('video/') ? 'video' : input.type.startsWith('image/') ? 'image' : null
  if (!kind) throw new UploadError('Only images and videos can be uploaded.')
  if (!Number.isInteger(input.size) || input.size <= 0) throw new UploadError('That file is empty.')
  const limit = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
  if (input.size > limit) throw new UploadError(kind === 'video' ? 'Videos can be up to 250 MB.' : 'Images can be up to 25 MB.')

  await mkdir(incomingDir(), { recursive: true })
  void sweepIncoming()
  const id = randomBytes(16).toString('hex')
  const meta: UploadMeta = { folder: input.folder as MediaFolder, base: slugBase(input.name), size: input.size, kind, userId: input.userId, createdAt: Date.now() }
  await writeFile(metaFile(id), JSON.stringify(meta))
  await writeFile(partFile(id), '')
  return { id, chunkSize: MAX_CHUNK_BYTES }
}

async function readMeta(id: string, userId: string) {
  if (!isUploadId(id)) throw new UploadError('Unknown upload.', 404)
  let meta: UploadMeta
  try {
    meta = JSON.parse(await readFile(metaFile(id), 'utf8')) as UploadMeta
  } catch {
    throw new UploadError('This upload has expired. Please try again.', 404)
  }
  if (meta.userId !== userId) throw new UploadError('Unknown upload.', 404)
  return meta
}

/**
 * Appends one piece at `offset`. Retries are safe: a piece the server already has is acknowledged
 * without being written twice, and a gap returns 409 with the byte count to resume from.
 */
export async function appendChunk(id: string, userId: string, offset: number, chunk: Uint8Array) {
  const meta = await readMeta(id, userId)
  if (chunk.byteLength === 0 || chunk.byteLength > MAX_CHUNK_BYTES) throw new UploadError('Invalid upload piece.')
  const received = (await stat(partFile(id))).size
  if (offset + chunk.byteLength <= received) return { received }
  if (offset !== received) throw Object.assign(new UploadError('Upload out of order.', 409), { received })
  if (received + chunk.byteLength > meta.size) throw new UploadError('The file is larger than announced.')
  const handle = await open(partFile(id), 'a')
  try {
    await handle.write(chunk)
  } finally {
    await handle.close()
  }
  return { received: received + chunk.byteLength }
}

/** Identifies a file by its first bytes; the browser-reported type and file extension are never trusted. */
function sniff(head: Buffer): { ext: string; kind: 'image' | 'video' } | null {
  const ascii = (start: number, end: number) => head.subarray(start, end).toString('latin1')
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ext: 'jpg', kind: 'image' }
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', kind: 'image' }
  if (ascii(0, 4) === 'GIF8') return { ext: 'gif', kind: 'image' }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { ext: 'webp', kind: 'image' }
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return { ext: 'webm', kind: 'video' }
  if (ascii(4, 8) === 'ftyp') {
    const brands = ascii(8, Math.min(head.length, 64))
    if (/avi[fs]/.test(brands)) return { ext: 'avif', kind: 'image' }
    if (/hei[cfx]|mif1|msf1/.test(ascii(8, 12))) return null // HEIC: browsers can't show it
    if (ascii(8, 12) === 'qt  ') return { ext: 'mov', kind: 'video' }
    return { ext: 'mp4', kind: 'video' }
  }
  if (['moov', 'mdat', 'wide', 'free', 'skip'].includes(ascii(4, 8))) return { ext: 'mov', kind: 'video' }
  return null
}

export async function completeUpload(id: string, userId: string) {
  const meta = await readMeta(id, userId)
  const part = partFile(id)
  const { size } = await stat(part)
  if (size !== meta.size) throw Object.assign(new UploadError('The upload is incomplete.', 409), { received: size })

  const handle = await open(part, 'r')
  const head = Buffer.alloc(64)
  try {
    await handle.read(head, 0, 64, 0)
  } finally {
    await handle.close()
  }
  const kind = sniff(head)
  if (!kind) {
    await discard(id)
    throw new UploadError('That file type isn’t supported. Use JPEG, PNG, WebP, AVIF or GIF images, or MP4, WebM or MOV videos (iPhone HEIC photos need converting to JPEG first).')
  }

  const month = new Date().toISOString().slice(0, 7)
  const name = `${meta.base}-${randomBytes(4).toString('hex')}.${kind.ext}`
  const dir = path.join(mediaRoot(), meta.folder, month)
  await mkdir(dir, { recursive: true })
  await rename(part, path.join(dir, name))
  await rm(metaFile(id), { force: true })
  return { url: `${MEDIA_PREFIX}${meta.folder}/${month}/${name}`, type: kind.kind }
}

async function discard(id: string) {
  await Promise.all([rm(partFile(id), { force: true }), rm(metaFile(id), { force: true })])
}

/** Removes abandoned uploads older than a day. */
async function sweepIncoming() {
  try {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000
    for (const entry of await readdir(incomingDir())) {
      const file = path.join(incomingDir(), entry)
      const info = await stat(file).catch(() => null)
      if (info && info.mtimeMs < cutoff) await rm(file, { force: true })
    }
  } catch {
    /* best effort */
  }
}

/* ───────────── Status (Settings page, /api/health) ───────────── */

/**
 * Confirms the media folder is writable and reports when it was first used. If `since` is older than
 * the latest deploy, uploads are surviving redeploys as intended.
 */
export async function storageStatus(options: { usage?: boolean } = {}) {
  const root = mediaRoot()
  try {
    await mkdir(root, { recursive: true })
    const marker = path.join(root, MARKER)
    let since: string
    try {
      since = (JSON.parse(await readFile(marker, 'utf8')) as { since: string }).since
    } catch {
      since = new Date().toISOString()
      await writeFile(marker, JSON.stringify({ since }))
    }
    const probe = path.join(root, `.probe-${randomBytes(4).toString('hex')}`)
    await writeFile(probe, 'ok')
    await rm(probe, { force: true })
    return { ok: true as const, root, since, ...(options.usage ? await usage(root) : {}) }
  } catch (error) {
    return { ok: false as const, root, error: (error as NodeJS.ErrnoException).code ?? 'unavailable' }
  }
}

async function usage(root: string) {
  let files = 0
  let bytes = 0
  const walk = async (dir: string, depth: number) => {
    if (depth > 4) return
    for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (entry.name.startsWith('.')) continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(full, depth + 1)
      else if (entry.isFile()) {
        files += 1
        bytes += (await stat(full).catch(() => ({ size: 0 }))).size
      }
    }
  }
  await walk(root, 0)
  return { files, bytes }
}
