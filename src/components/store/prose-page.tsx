import type { ReactNode } from 'react'
import { Mark } from '@/components/brand/logo'
import { renderEmphasis } from '@/components/ui/rich'

/** Editorial long-form layout: sticky "on this page" index beside beautifully set prose. */
export function ProsePage({
  eyebrow,
  title,
  intro,
  html,
  headings,
  aside,
  children,
}: {
  eyebrow: string
  title: string
  intro?: string
  html?: string
  headings?: { id: string; text: string }[]
  aside?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="bg-pearl pt-36 pb-24 md:pt-44 md:pb-32">
      <div className="shell grid gap-12 lg:grid-cols-[minmax(0,0.3fr)_minmax(0,1fr)] lg:gap-20">
        <aside className="self-start lg:sticky lg:top-32">
          <p className="eyebrow flex items-center gap-3 text-plum-600">
            <Mark tone="ink" className="h-5 w-auto" /> {eyebrow}
          </p>
          {headings && headings.length > 1 && (
            <nav aria-label="On this page" className="mt-10 hidden lg:block">
              <p className="micro text-muted">On this page</p>
              <ol className="mt-4 space-y-2.5 border-l border-mist">
                {headings.map((h, i) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} data-no-veil className="-ml-px flex gap-3 border-l border-transparent pl-4 text-sm text-muted transition-colors hover:border-plum-500 hover:text-body">
                      <span className="micro pt-0.5 text-silver-400">{String(i + 1).padStart(2, '0')}</span>
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {aside}
        </aside>
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(2.8rem,7vw,5.8rem)] leading-[0.92] tracking-[-0.03em] em-amethyst">{renderEmphasis(title)}</h1>
          {intro && <p className="mt-7 max-w-2xl text-[1.15rem] leading-relaxed text-muted">{intro}</p>}
          {html && <div className="prose-mz mt-14 max-w-2xl" dangerouslySetInnerHTML={{ __html: html }} />}
          {children}
        </div>
      </div>
    </section>
  )
}
