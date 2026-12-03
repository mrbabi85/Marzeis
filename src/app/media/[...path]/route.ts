import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { Readable } from 'node:stream'
import { CONTENT_TYPES, resolveMediaPath } from '@/lib/media-store'

export const dynamic = 'force-dynamic'

/**
 * Serves uploaded media from the media folder (see lib/media-store.ts). File names carry a random
 * suffix and are never overwritten, so they can be cached forever. Supports Range requests, which
 * Safari needs to play and seek video.
 */
async function serve(request: Request, params: Promise<{ path: string[] }>, withBody: boolean) {
  const file = resolveMediaPath((await params).path)
  const ext = file ? path.extname(file).slice(1).toLowerCase() : ''
  const contentType = CONTENT_TYPES[ext]
  if (!file || !contentType) return new Response('Not found', { status: 404 })

  const info = await stat(file).catch(() => null)
  if (!info?.isFile()) return new Response('Not found', { status: 404 })

  const etag = `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`
  const headers = new Headers({
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
    ETag: etag,
    'Last-Modified': info.mtime.toUTCString(),
    'X-Content-Type-Options': 'nosniff',
  })
  if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers })

  let start = 0
  let end = info.size - 1
  let status = 200
  const range = request.headers.get('range')
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
    if (match && (match[1] || match[2])) {
      if (match[1]) {
        start = Number(match[1])
        end = match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1
      } else {
        start = Math.max(0, info.size - Number(match[2]))
      }
      if (start > end || start >= info.size) {
        headers.set('Content-Range', `bytes */${info.size}`)
        return new Response(null, { status: 416, headers })
      }
      status = 206
      headers.set('Content-Range', `bytes ${start}-${end}/${info.size}`)
    }
  }
  headers.set('Content-Length', String(end - start + 1))
  if (!withBody) return new Response(null, { status, headers })

  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>
  return new Response(stream, { status, headers })
}

export function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return serve(request, params, true)
}

export function HEAD(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return serve(request, params, false)
}
