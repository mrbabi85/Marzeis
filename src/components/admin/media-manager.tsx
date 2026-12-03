'use client'

import { useRef, useState } from 'react'
import { useToast } from '@/components/admin/toast'
import { IconArrowLeft, IconArrowRight, IconStar, IconTrash, IconUpload, IconVideo } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

export type MediaDraft = {
  key: string
  url: string
  type: 'image' | 'video'
  alt: string
  posterUrl: string | null
  width: number | null
  height: number | null
  /** 0–100 while uploading. */
  progress?: number
  error?: string
}

const MAX_IMAGE = 25 * 1024 * 1024
const MAX_VIDEO = 250 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime'

function readImage(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve({ width: 0, height: 0 })
    img.src = url
  })
}

const ENDPOINT = '/api/admin/media'

async function readJson<T>(res: Response): Promise<T & { error?: string; received?: number }> {
  return (await res.json().catch(() => ({ error: `Upload failed (${res.status})` }))) as T & { error?: string; received?: number }
}

/**
 * Sends a file to the store's own media folder in pieces (see app/api/admin/media/route.ts), so
 * large videos never exceed the host's request-size limit. Each piece is retried up to 4 times,
 * resuming from whatever the server confirms it already holds.
 */
async function uploadToStore(file: Blob, name: string, folder: string, onProgress?: (pct: number) => void): Promise<{ url: string; type: 'image' | 'video' }> {
  const start = await fetch(`${ENDPOINT}?action=start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, name, type: file.type, size: file.size }),
  })
  const session = await readJson<{ id: string; chunkSize: number }>(start)
  if (!start.ok || !session.id) throw new Error(session.error ?? 'Upload could not start')

  let offset = 0
  let failures = 0
  while (offset < file.size) {
    const piece = file.slice(offset, offset + session.chunkSize)
    try {
      const res = await fetch(`${ENDPOINT}?id=${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream', 'x-upload-offset': String(offset) },
        body: piece,
      })
      const data = await readJson<{ received: number }>(res)
      if (res.ok || res.status === 409) {
        if (typeof data.received !== 'number') throw new Error(data.error ?? 'Upload failed')
        offset = data.received
        failures = 0
        onProgress?.((offset / file.size) * 100)
        continue
      }
      if (res.status < 500) throw Object.assign(new Error(data.error ?? 'Upload failed'), { fatal: true })
      throw new Error(data.error ?? 'Upload failed')
    } catch (error) {
      if ((error as { fatal?: boolean }).fatal || ++failures > 4) throw error
      await new Promise((r) => setTimeout(r, 800 * failures))
    }
  }

  const done = await fetch(`${ENDPOINT}?action=complete&id=${session.id}`, { method: 'POST' })
  const result = await readJson<{ url: string; type: 'image' | 'video' }>(done)
  if (!done.ok || !result.url) throw new Error(result.error ?? 'Upload could not be finished')
  return { url: result.url, type: result.type }
}

/** Reads a video's dimensions and grabs a frame to use as its poster image. */
function readVideo(url: string): Promise<{ width: number; height: number; poster: Blob | null }> {
  return new Promise((resolve) => {
    let settled = false
    const video = document.createElement('video')
    const finish = (poster: Blob | null) => {
      if (settled) return
      settled = true
      resolve({ width: video.videoWidth || 0, height: video.videoHeight || 0, poster })
    }
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.8, (video.duration || 1) / 3)
    }
    video.onseeked = () => {
      try {
        const scale = Math.min(1, 1600 / (video.videoWidth || 1600))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(video.videoWidth * scale)
        canvas.height = Math.round(video.videoHeight * scale)
        canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((blob) => finish(blob), 'image/jpeg', 0.86)
      } catch {
        finish(null)
      }
    }
    video.onerror = () => finish(null)
    window.setTimeout(() => finish(null), 20000)
    video.src = url
  })
}

export function MediaManager({
  media,
  setMedia,
  folder,
  single = false,
  accept = ACCEPT,
}: {
  media: MediaDraft[]
  setMedia: React.Dispatch<React.SetStateAction<MediaDraft[]>>
  folder: string
  /** Keep only one item (cover images, hero media). */
  single?: boolean
  accept?: string
}) {
  const toast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dropping, setDropping] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const patch = (key: string, next: Partial<MediaDraft>) => setMedia((list) => list.map((m) => (m.key === key ? { ...m, ...next } : m)))

  async function uploadFile(file: File) {
    const isVideo = file.type.startsWith('video/')
    const isImage = file.type.startsWith('image/')
    if (!isVideo && !isImage) {
      toast({ title: `${file.name} isn’t an image or video`, tone: 'error' })
      return
    }
    if ((isImage && file.size > MAX_IMAGE) || (isVideo && file.size > MAX_VIDEO)) {
      toast({ title: `${file.name} is too large`, description: isImage ? 'Images can be up to 25 MB.' : 'Videos can be up to 250 MB.', tone: 'error' })
      return
    }

    const key = crypto.randomUUID()
    const local = URL.createObjectURL(file)
    const draft: MediaDraft = { key, url: local, type: isVideo ? 'video' : 'image', alt: '', posterUrl: null, width: null, height: null, progress: 0 }
    setMedia((list) => (single ? [draft] : [...list, draft]))

    try {
      const meta = isVideo ? await readVideo(local) : { ...(await readImage(local)), poster: null }
      const stored = await uploadToStore(file, file.name, folder, (pct) => patch(key, { progress: Math.min(99, Math.round(pct)) }))
      let posterUrl: string | null = null
      if (meta.poster) {
        const base = file.name.replace(/\.[^.]+$/, '')
        posterUrl = (await uploadToStore(meta.poster, `${base}-poster.jpg`, folder)).url
      }
      patch(key, { url: stored.url, type: stored.type, posterUrl, width: meta.width || null, height: meta.height || null, progress: undefined })
      window.setTimeout(() => URL.revokeObjectURL(local), 5000)
    } catch (error) {
      patch(key, { error: (error as Error).message || 'Upload failed', progress: undefined })
    }
  }

  const onFiles = (files: FileList | null) => {
    if (!files?.length) return
    const list = single ? [files[0]] : Array.from(files)
    list.forEach((f) => void uploadFile(f))
  }

  const move = (from: number, to: number) =>
    setMedia((list) => {
      if (to < 0 || to >= list.length || from === to) return list
      const next = [...list]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })

  const remove = (key: string) => setMedia((list) => list.filter((m) => m.key !== key))

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          setDropping(true)
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDropping(false)
      }}
      onDrop={(e) => {
        if (e.dataTransfer.files.length) {
          e.preventDefault()
          setDropping(false)
          onFiles(e.dataTransfer.files)
        }
      }}
      className={cn('rounded-2xl transition', dropping && 'ring-2 ring-plum-400 ring-offset-4 ring-offset-ink')}
    >
      <input ref={inputRef} type="file" accept={accept} multiple={!single} className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = '' }} />
      <ul className={cn('grid gap-3', single ? 'grid-cols-1 sm:max-w-sm' : 'grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4')}>
        {media.map((m, i) => (
          <li
            key={m.key}
            draggable={!single && m.progress === undefined}
            onDragStart={(e) => {
              setDragIndex(i)
              e.dataTransfer.effectAllowed = 'move'
            }}
            onDragOver={(e) => {
              if (dragIndex !== null) e.preventDefault()
            }}
            onDrop={(e) => {
              if (dragIndex === null) return
              e.preventDefault()
              e.stopPropagation()
              move(dragIndex, i)
              setDragIndex(null)
            }}
            onDragEnd={() => setDragIndex(null)}
            className={cn('group', dragIndex === i && 'opacity-40')}
          >
            <div className={cn('relative overflow-hidden rounded-2xl bg-body/[0.04] ring-1 ring-body/10', single ? 'aspect-video' : 'aspect-[4/5]', !single && 'cursor-grab active:cursor-grabbing')}>
              {m.type === 'video' ? (
                <video
                  src={m.url}
                  poster={m.posterUrl ?? undefined}
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                  onMouseEnter={(e) => void e.currentTarget.play().catch(() => {})}
                  onMouseLeave={(e) => e.currentTarget.pause()}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="h-full w-full object-cover" draggable={false} />
              )}
              {!single && i === 0 && (
                <span className="absolute top-2 left-2 rounded-full bg-plum-500/85 px-2 py-0.5 text-[0.58rem] tracking-[0.14em] text-white uppercase shadow">Cover</span>
              )}
              {m.type === 'video' && (
                <span className="glass-silver absolute top-2 right-2 grid size-7 place-items-center rounded-full text-body">
                  <IconVideo size={13} />
                </span>
              )}
              {m.progress !== undefined && (
                <div className="absolute inset-0 grid place-items-center bg-pearl/80 backdrop-blur-sm">
                  <div className="w-2/3 text-center">
                    <div className="h-1 overflow-hidden rounded-full bg-body/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-plum-500 to-plum-200 transition-[width] duration-300" style={{ width: `${m.progress}%` }} />
                    </div>
                    <p className="micro mt-2 text-silver-800">Uploading {m.progress}%</p>
                  </div>
                </div>
              )}
              {m.error && (
                <div className="absolute inset-0 grid place-items-center bg-rose-50/95 p-3 text-center">
                  <p className="text-xs text-rose-800">{m.error}</p>
                </div>
              )}
              <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1 transition md:opacity-0 md:group-hover:opacity-100">
                {!single ? (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="glass-silver grid size-8 place-items-center rounded-full text-body disabled:opacity-30" aria-label="Move earlier">
                      <IconArrowLeft size={13} />
                    </button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === media.length - 1} className="glass-silver grid size-8 place-items-center rounded-full text-body disabled:opacity-30" aria-label="Move later">
                      <IconArrowRight size={13} />
                    </button>
                    {i !== 0 && (
                      <button type="button" onClick={() => move(i, 0)} className="glass-silver grid size-8 place-items-center rounded-full text-body" aria-label="Make cover">
                        <IconStar size={13} />
                      </button>
                    )}
                  </div>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => remove(m.key)} className="grid size-8 place-items-center rounded-full bg-rose-500/80 text-white" aria-label="Remove">
                  <IconTrash size={13} />
                </button>
              </div>
            </div>
            <input
              value={m.alt}
              onChange={(e) => patch(m.key, { alt: e.target.value })}
              placeholder={m.type === 'video' ? 'Describe the video' : 'Alt text — describe the image'}
              className="a-input mt-2 h-9 text-xs"
              aria-label="Alternative text"
            />
          </li>
        ))}
        {(!single || media.length === 0) && (
          <li>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-body/15 bg-body/[0.02] p-4 text-center text-silver-700 transition hover:border-plum-500/60 hover:bg-body/[0.04] hover:text-body',
                single ? 'aspect-video' : 'aspect-[4/5]',
              )}
            >
              <span className="grid size-11 place-items-center rounded-full bg-body/[0.05]">
                <IconUpload size={18} />
              </span>
              <span className="text-sm">{single ? 'Upload media' : 'Add images or videos'}</span>
              <span className="text-[0.68rem] leading-relaxed text-silver-600">Drop files here · JPG, PNG, WebP, AVIF, MP4, WebM, MOV</span>
            </button>
          </li>
        )}
      </ul>
    </div>
  )
}
