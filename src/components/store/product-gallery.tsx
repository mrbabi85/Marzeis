'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { IconArrowLeft, IconArrowRight, IconClose, IconPause, IconPlay } from '@/components/ui/icons'
import type { MediaItem } from '@/lib/queries'
import { cn, pad2 } from '@/lib/utils'

function VideoView({ item, contain }: { item: MediaItem; contain?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && playing) el.play().catch(() => {})
      else el.pause()
    })
    io.observe(el)
    return () => io.disconnect()
  }, [playing])

  return (
    <>
      <video
        ref={ref}
        src={item.url}
        poster={item.posterUrl ?? undefined}
        muted
        loop
        playsInline
        autoPlay
        preload="metadata"
        className={cn('absolute inset-0 h-full w-full', contain ? 'object-contain' : 'object-cover')}
        aria-label={item.alt || undefined}
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          const el = ref.current
          if (!el) return
          if (el.paused) {
            el.play().catch(() => {})
            setPlaying(true)
          } else {
            el.pause()
            setPlaying(false)
          }
        }}
        className="glass-silver absolute right-4 bottom-4 z-10 grid size-11 place-items-center rounded-full text-body"
        aria-label={playing ? 'Pause video' : 'Play video'}
      >
        {playing ? <IconPause size={16} /> : <IconPlay size={16} />}
      </button>
    </>
  )
}

function MediaView({ item, sizes, eager, contain }: { item: MediaItem; sizes: string; eager?: boolean; contain?: boolean }) {
  if (item.type === 'video') return <VideoView item={item} contain={contain} />
  return (
    <Image
      src={item.url}
      alt={item.alt}
      fill
      sizes={sizes}
      loading={eager ? 'eager' : undefined}
      fetchPriority={eager ? 'high' : undefined}
      quality={contain ? 85 : 75}
      className={contain ? 'object-contain' : 'object-cover'}
    />
  )
}

/**
 * One set of media elements, two layouts: a swipeable full-bleed strip on phones and tablets,
 * an editorial grid on desktop. A single DOM means no image is ever downloaded twice.
 */
export function ProductGallery({ media, name }: { media: MediaItem[]; name: string }) {
  const [index, setIndex] = useState(0)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  const onScroll = useCallback(() => {
    const el = trackRef.current
    if (!el || el.scrollWidth <= el.clientWidth + 2) return
    setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
  }, [])

  if (!media.length) {
    return <div className="img-shimmer aspect-[4/5] rounded-[1.6rem]" role="img" aria-label={`${name} — imagery coming soon`} />
  }

  const wide = (i: number) => i === 0 || media.length === 2

  return (
    <div className="relative -mx-4 md:-mx-8 lg:mx-0">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto lg:grid lg:snap-none lg:grid-cols-2 lg:gap-3 lg:overflow-visible"
        aria-label={`${name} gallery`}
      >
        {media.map((m, i) => {
          const zoomable = m.type === 'image'
          return (
            <div
              key={m.id}
              role={zoomable ? 'button' : undefined}
              tabIndex={zoomable ? 0 : undefined}
              aria-label={zoomable ? `Enlarge image ${i + 1} of ${media.length}` : undefined}
              onClick={() => zoomable && setLightbox(i)}
              onKeyDown={(e) => {
                if (zoomable && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  setLightbox(i)
                }
              }}
              className={cn(
                'group viewfinder relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-pearl-2 text-white lg:w-auto lg:rounded-[1.5rem]',
                wide(i) && 'lg:col-span-2',
                zoomable && 'cursor-zoom-in',
              )}
            >
              <MediaView item={m} sizes={wide(i) ? '(min-width: 1024px) 58vw, 100vw' : '(min-width: 1024px) 29vw, 100vw'} eager={i === 0} />
              <span className="vf tl hidden opacity-0 transition-opacity duration-500 group-hover:opacity-70 lg:block" />
              <span className="vf br hidden opacity-0 transition-opacity duration-500 group-hover:opacity-70 lg:block" />
              <span className="micro absolute top-4 right-5 hidden text-white/80 mix-blend-difference lg:block">{pad2(i + 1)}</span>
            </div>
          )
        })}
      </div>

      {media.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-between px-5 lg:hidden">
          <span className="glass-silver micro rounded-full px-3 py-1.5 text-body">
            {pad2(index + 1)} / {pad2(media.length)}
          </span>
          <span className="flex gap-1.5">
            {media.map((m, i) => (
              <span key={m.id} className={cn('h-1 rounded-full bg-white transition-all duration-500', i === index ? 'w-6 opacity-100' : 'w-1.5 opacity-50')} />
            ))}
          </span>
        </div>
      )}

      {lightbox !== null && <Lightbox media={media} start={lightbox} name={name} onClose={() => setLightbox(null)} />}
    </div>
  )
}

function Lightbox({ media, start, name, onClose }: { media: MediaItem[]; start: number; name: string; onClose: () => void }) {
  const [i, setI] = useState(start)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((v) => (v + 1) % media.length)
      if (e.key === 'ArrowLeft') setI((v) => (v - 1 + media.length) % media.length)
    }
    window.addEventListener('keydown', onKey)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = ''
    }
  }, [media.length, onClose])

  return (
    <div className="fixed inset-0 z-[85] animate-[fade-in_0.4s_ease_both] bg-pearl/95 text-body backdrop-blur-xl" role="dialog" aria-modal="true" aria-label={`${name} images`}>
      <div className="absolute inset-4 top-16 bottom-24 md:inset-10 md:top-20 md:bottom-24">
        <MediaView item={media[i]} sizes="100vw" contain />
      </div>
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 md:p-6">
        <span className="micro text-silver-600">
          {name} — {pad2(i + 1)} / {pad2(media.length)}
        </span>
        <button type="button" onClick={onClose} className="icon-btn border border-body/15 bg-white/70 hover:bg-white" aria-label="Close">
          <IconClose size={18} />
        </button>
      </div>
      {media.length > 1 && (
        <div className="absolute inset-x-0 bottom-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setI((v) => (v - 1 + media.length) % media.length)}
            className="icon-btn size-12 border border-body/15 bg-white/70 hover:bg-white"
            aria-label="Previous image"
          >
            <IconArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => setI((v) => (v + 1) % media.length)}
            className="icon-btn size-12 border border-body/15 bg-white/70 hover:bg-white"
            aria-label="Next image"
          >
            <IconArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
