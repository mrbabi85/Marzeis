'use client'

import { useEffect, useRef, useState } from 'react'
import { MediaManager, type MediaDraft } from '@/components/admin/media-manager'
import { isVideoUrl } from '@/lib/utils'

const IMAGES = 'image/jpeg,image/png,image/webp,image/avif'

/** A single uploaded file bound to a URL string (hero media, section images, covers). */
export function ImageField({
  label,
  value,
  onChange,
  folder,
  allowVideo = false,
  hint,
}: {
  label: string
  value: string
  onChange: (url: string) => void
  folder: string
  allowVideo?: boolean
  hint?: string
}) {
  const [media, setMedia] = useState<MediaDraft[]>(
    value ? [{ key: value, url: value, type: isVideoUrl(value) ? 'video' : 'image', alt: '', posterUrl: null, width: null, height: null }] : [],
  )
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    if (media.some((m) => m.progress !== undefined)) return
    const ready = media.find((m) => !m.error && !m.url.startsWith('blob:'))
    const url = ready?.url ?? ''
    if (url !== value) onChangeRef.current(url)
  }, [media, value])

  return (
    <div>
      <span className="a-label">{label}</span>
      <MediaManager media={media} setMedia={setMedia} folder={folder} single accept={allowVideo ? `${IMAGES},video/mp4,video/webm,video/quicktime` : IMAGES} />
      {hint && <p className="mt-1.5 text-xs text-silver-600">{hint}</p>}
    </div>
  )
}
