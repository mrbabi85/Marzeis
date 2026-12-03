import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { appendChunk, completeUpload, MAX_CHUNK_BYTES, startUpload, UploadError } from '@/lib/media-store'

export const dynamic = 'force-dynamic'

/*
 * Uploads in three steps so large videos never hit a proxy's request-size limit:
 *   POST ?action=start             { folder, name, type, size } → { id, chunkSize }
 *   PUT  ?id=…  (x-upload-offset)  raw bytes, ≤ chunkSize       → { received }
 *   POST ?action=complete&id=…                                   → { url, type }
 */

const startSchema = z.object({
  folder: z.string().max(40),
  name: z.string().max(240),
  type: z.string().max(100),
  size: z.number().int().positive(),
})

function fail(error: unknown) {
  if (error instanceof UploadError) {
    const received = (error as UploadError & { received?: number }).received
    return NextResponse.json({ error: error.message, ...(received !== undefined ? { received } : {}) }, { status: error.status })
  }
  console.error('[media upload]', error)
  return NextResponse.json({ error: 'The upload failed on the server. Please try again.' }, { status: 500 })
}

async function signedIn() {
  const user = await getCurrentUser()
  if (!user) throw new UploadError('Please sign in again to upload.', 401)
  return user
}

export async function POST(request: NextRequest) {
  try {
    const user = await signedIn()
    const action = request.nextUrl.searchParams.get('action')
    if (action === 'start') {
      const parsed = startSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) throw new UploadError('Invalid upload request.')
      return NextResponse.json(await startUpload({ ...parsed.data, userId: user.id }))
    }
    if (action === 'complete') {
      return NextResponse.json(await completeUpload(request.nextUrl.searchParams.get('id') ?? '', user.id))
    }
    throw new UploadError('Unknown action.')
  } catch (error) {
    return fail(error)
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await signedIn()
    const offset = Number(request.headers.get('x-upload-offset'))
    if (!Number.isSafeInteger(offset) || offset < 0) throw new UploadError('Invalid upload offset.')
    const declared = Number(request.headers.get('content-length') ?? 0)
    if (declared > MAX_CHUNK_BYTES) throw new UploadError('Upload piece too large.', 413)
    const chunk = new Uint8Array(await request.arrayBuffer())
    return NextResponse.json(await appendChunk(request.nextUrl.searchParams.get('id') ?? '', user.id, offset, chunk))
  } catch (error) {
    return fail(error)
  }
}
