'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Mark } from '@/components/brand/logo'
import { IconArrowUpRight, IconClose, IconWhatsApp } from '@/components/ui/icons'
import { cn, whatsappLink } from '@/lib/utils'

const PROMPTS = [
  'Help me choose a fragrance',
  'Which bedding size do I need?',
  'Tell me about your chai',
  'I have a question about my order',
  'I would like to send a gift',
]

const promptClass =
  'group flex items-center justify-between rounded-2xl border border-body/10 bg-white/60 px-4 py-3 text-sm text-body/85 transition hover:border-plum-400/60 hover:bg-white'

export function WhatsAppConcierge({ number, greeting, hours }: { number: string; greeting: string; hours: string }) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setPage(window.location.href)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  const link = (text: string) => whatsappLink(number, `${greeting}\n\n${text}${page ? `\n\n${page}` : ''}`)

  return (
    <div ref={panelRef} className="wa-float fixed right-4 bottom-4 z-40 transition-[bottom,opacity,transform,visibility] duration-500 md:right-6 md:bottom-6">
      {/* Absolutely positioned so the closed panel never occupies (and blocks taps on) the page beneath. */}
      <div
        className={cn(
          'panel-silver frame-plum absolute right-0 bottom-[calc(100%+0.75rem)] w-[min(22rem,calc(100vw-2rem))] origin-bottom-right overflow-hidden rounded-[1.6rem] text-body transition-all duration-500 ease-[var(--ease-expo)]',
          open ? 'visible translate-y-0 scale-100 opacity-100' : 'pointer-events-none invisible translate-y-3 scale-95 opacity-0',
        )}
        role="dialog"
        aria-label="WhatsApp concierge"
        aria-hidden={!open}
      >
        <div className="relative flex items-center gap-3 border-b border-body/10 px-5 py-4">
          <span className="relative grid size-11 place-items-center rounded-full bg-gradient-to-b from-white to-pearl-2 ring-1 ring-body/10">
            <Mark tone="ink" className="h-6 w-auto" />
            <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-white bg-[#3ddc84]" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg leading-tight">Marzeis Concierge</p>
            <p className="text-xs text-muted">{hours}</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="icon-btn ml-auto size-9 hover:bg-body/[0.06]" aria-label="Close concierge">
            <IconClose size={16} />
          </button>
        </div>
        <div className="space-y-2.5 px-5 py-5">
          <p className="rounded-2xl rounded-tl-sm bg-pearl-2 px-4 py-3 text-sm leading-relaxed text-body/80">
            Hello — how may we help? Choose a topic and we will continue on WhatsApp.
          </p>
          <div className="flex flex-col gap-2 pt-1">
            {PROMPTS.map((prompt) =>
              number ? (
                <a key={prompt} href={link(prompt)} target="_blank" rel="noopener noreferrer" className={promptClass}>
                  {prompt}
                  <IconArrowUpRight size={15} className="text-plum-700 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </a>
              ) : (
                <Link key={prompt} href="/contact" onClick={() => setOpen(false)} className={promptClass}>
                  {prompt}
                  <IconArrowUpRight size={15} className="text-plum-700 opacity-60" />
                </Link>
              ),
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp concierge' : 'Chat with us on WhatsApp'}
        className="group relative flex h-14 items-center gap-2 rounded-full pr-5 pl-1.5 text-white transition-transform duration-500 ease-[var(--ease-expo)] hover:-translate-y-0.5 active:scale-95"
        style={{
          background:
            'radial-gradient(120% 120% at 50% -30%, rgba(190,255,215,0.9) 0%, rgba(190,255,215,0) 46%), linear-gradient(180deg, #3ad37f 0%, #1ea463 48%, #0f7a45 52%, #1c9a5c 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -2px 6px rgba(0,40,20,0.4), 0 18px 40px -12px rgba(20,160,90,0.6)',
        }}
      >
        <span className="grid size-11 place-items-center rounded-full bg-black/15">
          <IconWhatsApp size={24} />
        </span>
        <span className="text-[0.7rem] font-medium tracking-[0.18em] uppercase">
          <span className="hidden sm:inline">Concierge</span>
          <span className="sm:hidden">Chat</span>
        </span>
        <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/25" />
        {!open && <span className="absolute -top-0.5 -right-0.5 size-3 animate-ping rounded-full bg-[#9dffc6]/70" />}
      </button>
    </div>
  )
}
