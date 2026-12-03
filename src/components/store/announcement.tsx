'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export function Announcement({ messages }: { messages: string[] }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (messages.length < 2) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % messages.length), 4800)
    return () => window.clearInterval(id)
  }, [messages.length])

  if (!messages.length) return null

  return (
    <div className="surface-silver relative h-9 overflow-hidden text-silver-700">
      <div className="rule-plum pointer-events-none absolute inset-x-0 bottom-0 opacity-70" />
      {messages.map((message, i) => (
        <p
          key={message}
          aria-hidden={i !== index}
          className={cn(
            'absolute inset-0 flex items-center justify-center px-4 text-center text-[0.68rem] tracking-[0.16em] uppercase transition-all duration-700 ease-[var(--ease-expo)]',
            i === index ? 'translate-y-0 opacity-100' : i === (index + messages.length - 1) % messages.length ? '-translate-y-full opacity-0' : 'translate-y-full opacity-0',
          )}
        >
          <span className="truncate">{message}</span>
        </p>
      ))}
    </div>
  )
}
