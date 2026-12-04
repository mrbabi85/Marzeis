'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { resetContent, saveContent } from '@/app/admin/actions/content'
import { Segmented, Toggle } from '@/components/admin/controls'
import { ImageField } from '@/components/admin/image-field'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'
import { IconArrowLeft, IconArrowRight, IconPlus, IconTrash } from '@/components/ui/icons'
import type { AnnouncementContent, HeroContent, HomeContent, NavLink } from '@/lib/content-defaults'
import { DEPARTMENT_LABELS, DEPARTMENTS } from '@/lib/departments'
import { cn } from '@/lib/utils'

type Tab = 'hero' | 'announcement' | 'sections'

function useSaver(key: string) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const save = (data: unknown) =>
    start(async () => {
      const res = await saveContent(key, data)
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: res.message ?? 'Saved', description: 'Visitors will see the update on their next visit.' })
      router.refresh()
    })
  const reset = () => {
    if (!window.confirm('Restore the original copy for this block? Your edits will be replaced.')) return
    start(async () => {
      const res = await resetContent(key)
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: res.message ?? 'Restored' })
      router.refresh()
    })
  }
  return { save, reset, pending }
}

function LinkFields({ value, onChange, label }: { value: NavLink; onChange: (v: NavLink) => void; label: string }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label={`${label} — label`}>
        <input className="a-input" value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
      </Field>
      <Field label="Link">
        <input className="a-input font-mono text-[0.8rem]" value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} placeholder="/shop/bedding" />
      </Field>
    </div>
  )
}

function SaveBar({ onSave, onReset, pending }: { onSave: () => void; onReset: () => void; pending: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={onSave} disabled={pending} className="btn btn-gloss btn-sm">
        <span>{pending ? 'Publishing…' : 'Publish changes'}</span>
      </button>
      <button type="button" onClick={onReset} disabled={pending} className="btn btn-chrome btn-sm">
        <span>Restore original</span>
      </button>
      <a href="/" target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-plum-700 hover:underline">
        Preview storefront ↗
      </a>
    </div>
  )
}

function HeroEditor({ initial, products }: { initial: HeroContent; products: { slug: string; name: string }[] }) {
  const [hero, setHero] = useState(initial)
  const { save, reset, pending } = useSaver('hero')
  const set = <K extends keyof HeroContent>(k: K, v: HeroContent[K]) => setHero((h) => ({ ...h, [k]: v }))
  const lines = hero.headline.split('\n')

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <Card title="Hero" description="The first thing every visitor sees.">
        <div className="grid gap-4">
          <Field label="Eyebrow">
            <input className="a-input" value={hero.eyebrow} onChange={(e) => set('eyebrow', e.target.value)} />
          </Field>
          <Field label="Headline" hint="Press Enter for a new line. Wrap a word in *asterisks* to set it in italic.">
            <textarea className="a-textarea min-h-24 font-display text-lg" value={hero.headline} onChange={(e) => set('headline', e.target.value)} />
          </Field>
          <Field label="Supporting line" counter={{ value: hero.subheadline.length, max: 320 }}>
            <textarea className="a-textarea min-h-20" value={hero.subheadline} onChange={(e) => set('subheadline', e.target.value)} />
          </Field>
          <LinkFields label="Primary button" value={hero.primaryCta} onChange={(v) => set('primaryCta', v)} />
          <LinkFields label="Secondary button" value={hero.secondaryCta} onChange={(v) => set('secondaryCta', v)} />
          <Field label="Featured product capsule" hint="The floating card in the hero’s corner (desktop).">
            <select className="a-select" value={hero.featuredProductSlug} onChange={(e) => set('featuredProductSlug', e.target.value)}>
              <option value="">First featured product</option>
              {products.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="border-t border-body/[0.08] pt-5">
            <span className="a-label">Background</span>
            <Segmented
              value={hero.mediaType}
              onChange={(v) => set('mediaType', v)}
              options={[
                { value: 'shader', label: 'Liquid silk (animated)' },
                { value: 'image', label: 'Image' },
                { value: 'video', label: 'Video' },
              ]}
            />
            {hero.mediaType !== 'shader' && (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <ImageField
                  key={hero.mediaType}
                  label={hero.mediaType === 'video' ? 'Video (MP4/WebM)' : 'Image'}
                  value={hero.mediaUrl}
                  onChange={(url) => set('mediaUrl', url)}
                  folder="content/hero"
                  allowVideo={hero.mediaType === 'video'}
                  hint={hero.mediaType === 'video' ? 'Keep it under ~15 seconds and 10 MB for fast loading. It loops silently.' : 'Landscape, at least 2400px wide.'}
                />
                {hero.mediaType === 'video' && (
                  <ImageField label="Poster image" value={hero.posterUrl} onChange={(url) => set('posterUrl', url)} folder="content/hero" hint="Shown while the video loads." />
                )}
              </div>
            )}
          </div>
          <div className="border-t border-body/[0.08] pt-5">
            <SaveBar pending={pending} onSave={() => save(hero)} onReset={reset} />
          </div>
        </div>
      </Card>
      <div className="xl:sticky xl:top-8 xl:self-start">
        <p className="a-label">Live preview</p>
        <div className="panel-silver frame-plum relative overflow-hidden rounded-[1.6rem] p-7">
          <p className="eyebrow text-plum-700">{hero.eyebrow}</p>
          <p className="font-display mt-4 text-[2.6rem] leading-[0.92] tracking-[-0.03em]">
            {lines.map((line, i) => (
              <span key={i} className="block text-chrome-dark">
                {line.split(/(\*[^*]+\*)/g).map((part, j) => (part.startsWith('*') && part.endsWith('*') && part.length > 2 ? <em key={j}>{part.slice(1, -1)}</em> : part))}
              </span>
            ))}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-silver-800">{hero.subheadline}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="btn btn-gloss btn-sm">
              <span>{hero.primaryCta.label}</span>
            </span>
            <span className="btn btn-chrome btn-sm">
              <span>{hero.secondaryCta.label}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function AnnouncementEditor({ initial }: { initial: AnnouncementContent }) {
  const [data, setData] = useState(initial)
  const { save, reset, pending } = useSaver('announcement')
  const setMsg = (i: number, v: string) => setData((d) => ({ ...d, messages: d.messages.map((m, j) => (j === i ? v : m)) }))
  const move = (i: number, dir: -1 | 1) =>
    setData((d) => {
      const next = [...d.messages]
      const j = i + dir
      if (j < 0 || j >= next.length) return d
      ;[next[i], next[j]] = [next[j], next[i]]
      return { ...d, messages: next }
    })

  return (
    <Card title="Announcement bar" description="The slim rotating strip above the navigation.">
      <Toggle checked={data.enabled} onChange={(v) => setData((d) => ({ ...d, enabled: v }))} label="Show the announcement bar" />
      <div className="mt-5 space-y-2">
        {data.messages.map((m, i) => (
          <div key={i} className="flex gap-2">
            <input className="a-input" value={m} onChange={(e) => setMsg(i, e.target.value)} maxLength={160} />
            <button type="button" onClick={() => move(i, -1)} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver-700 hover:bg-body/[0.05]" aria-label="Move up">
              <IconArrowLeft size={14} className="rotate-90" />
            </button>
            <button type="button" onClick={() => move(i, 1)} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver-700 hover:bg-body/[0.05]" aria-label="Move down">
              <IconArrowRight size={14} className="rotate-90" />
            </button>
            <button
              type="button"
              onClick={() => setData((d) => ({ ...d, messages: d.messages.filter((_, j) => j !== i) }))}
              className="grid size-11 shrink-0 place-items-center rounded-xl text-silver-700 hover:bg-rose-50 hover:text-rose-600"
              aria-label="Remove message"
            >
              <IconTrash size={15} />
            </button>
          </div>
        ))}
        {data.messages.length < 6 && (
          <button type="button" onClick={() => setData((d) => ({ ...d, messages: [...d.messages, ''] }))} className="btn btn-chrome btn-sm">
            <IconPlus size={14} />
            <span>Add message</span>
          </button>
        )}
      </div>
      <div className="mt-6 border-t border-body/[0.08] pt-5">
        <SaveBar pending={pending} onSave={() => save({ ...data, messages: data.messages.map((m) => m.trim()).filter(Boolean) })} onReset={reset} />
      </div>
    </Card>
  )
}

function Section({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group a-card overflow-hidden" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-[0.95rem] font-medium md:px-6 [&::-webkit-details-marker]:hidden">
        {title}
        <IconPlus size={16} className="text-silver-600 transition-transform duration-300 group-open:rotate-45" />
      </summary>
      <div className="border-t border-body/[0.08] p-5 md:p-6">{children}</div>
    </details>
  )
}

function SectionsEditor({ initial }: { initial: HomeContent }) {
  const [home, setHome] = useState(initial)
  const { save, reset, pending } = useSaver('home')
  const patch = <K extends keyof HomeContent>(k: K, v: Partial<HomeContent[K]>) => setHome((h) => ({ ...h, [k]: { ...(h[k] as object), ...(v as object) } as HomeContent[K] }))

  return (
    <div className="space-y-3">
      <Section title="01 · Featured carousel heading" open>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Eyebrow">
            <input className="a-input" value={home.featured.eyebrow} onChange={(e) => patch('featured', { eyebrow: e.target.value })} />
          </Field>
          <Field label="Title" hint="*Italic* supported">
            <input className="a-input" value={home.featured.title} onChange={(e) => patch('featured', { title: e.target.value })} />
          </Field>
          <Field label="Subtitle" className="md:col-span-2">
            <input className="a-input" value={home.featured.subtitle} onChange={(e) => patch('featured', { subtitle: e.target.value })} />
          </Field>
        </div>
        <p className="mt-3 text-xs text-silver-600">Products appear here when “Featured” is switched on in the product editor.</p>
      </Section>

      <Section title="02 · Bedding, Perfume & Chai panels">
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {DEPARTMENTS.map((k) => (
            <div key={k} className="space-y-4">
              <p className="eyebrow text-plum-700">{DEPARTMENT_LABELS[k]}</p>
              {k === 'chai' && (
                <p className="text-xs text-silver-600">Shown as a wide panel under the other two. Until a chai product is live it reads “Coming soon”; the image is optional.</p>
              )}
              <Field label="Title">
                <input className="a-input" value={home.worlds[k].title} onChange={(e) => setHome((h) => ({ ...h, worlds: { ...h.worlds, [k]: { ...h.worlds[k], title: e.target.value } } }))} />
              </Field>
              <Field label="Text">
                <textarea className="a-textarea min-h-20" value={home.worlds[k].text} onChange={(e) => setHome((h) => ({ ...h, worlds: { ...h.worlds, [k]: { ...h.worlds[k], text: e.target.value } } }))} />
              </Field>
              <LinkFields label="Button" value={home.worlds[k].cta} onChange={(v) => setHome((h) => ({ ...h, worlds: { ...h.worlds, [k]: { ...h.worlds[k], cta: v } } }))} />
              <ImageField label="Image" value={home.worlds[k].image} onChange={(url) => setHome((h) => ({ ...h, worlds: { ...h.worlds, [k]: { ...h.worlds[k], image: k === 'chai' ? url : url || h.worlds[k].image } } }))} folder="content/home" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Marquee words">
        <Field label="Words" hint="Comma separated — they scroll across the dark band.">
          <input className="a-input" value={home.marquee.join(', ')} onChange={(e) => setHome((h) => ({ ...h, marquee: e.target.value.split(',').map((w) => w.trimStart()) }))} />
        </Field>
      </Section>

      <Section title="Philosophy statement">
        <div className="grid gap-4">
          <Field label="Eyebrow">
            <input className="a-input" value={home.manifesto.eyebrow} onChange={(e) => patch('manifesto', { eyebrow: e.target.value })} />
          </Field>
          <Field label="Statement" hint="Its words light up one by one as visitors scroll.">
            <textarea className="a-textarea" value={home.manifesto.statement} onChange={(e) => patch('manifesto', { statement: e.target.value })} />
          </Field>
        </div>
      </Section>

      <Section title="03 · Scent library heading">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Eyebrow">
            <input className="a-input" value={home.scentLibrary.eyebrow} onChange={(e) => patch('scentLibrary', { eyebrow: e.target.value })} />
          </Field>
          <Field label="Title">
            <input className="a-input" value={home.scentLibrary.title} onChange={(e) => patch('scentLibrary', { title: e.target.value })} />
          </Field>
          <Field label="Text" className="md:col-span-2">
            <input className="a-input" value={home.scentLibrary.text} onChange={(e) => patch('scentLibrary', { text: e.target.value })} />
          </Field>
        </div>
      </Section>

      <Section title="04 · Materials">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Eyebrow">
            <input className="a-input" value={home.materials.eyebrow} onChange={(e) => patch('materials', { eyebrow: e.target.value })} />
          </Field>
          <Field label="Title">
            <input className="a-input" value={home.materials.title} onChange={(e) => patch('materials', { title: e.target.value })} />
          </Field>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {home.materials.items.map((item, i) => {
            const setItem = (v: Partial<typeof item>) => setHome((h) => ({ ...h, materials: { ...h.materials, items: h.materials.items.map((x, j) => (j === i ? { ...x, ...v } : x)) } }))
            return (
              <div key={i} className="space-y-3 rounded-2xl bg-body/[0.02] p-4 ring-1 ring-body/[0.08]">
                <Field label="Name">
                  <input className="a-input" value={item.name} onChange={(e) => setItem({ name: e.target.value })} />
                </Field>
                <Field label="Specification">
                  <input className="a-input" value={item.spec} onChange={(e) => setItem({ spec: e.target.value })} />
                </Field>
                <Field label="Text">
                  <textarea className="a-textarea min-h-20" value={item.text} onChange={(e) => setItem({ text: e.target.value })} />
                </Field>
                <ImageField label="Image" value={item.image} onChange={(url) => setItem({ image: url || item.image })} folder="content/home" />
              </div>
            )
          })}
        </div>
      </Section>

      <Section title="Our story">
        <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
          <div className="grid gap-4">
            <Field label="Eyebrow">
              <input className="a-input" value={home.story.eyebrow} onChange={(e) => patch('story', { eyebrow: e.target.value })} />
            </Field>
            <Field label="Title">
              <input className="a-input" value={home.story.title} onChange={(e) => patch('story', { title: e.target.value })} />
            </Field>
            <Field label="Body">
              <textarea className="a-textarea min-h-36" value={home.story.body} onChange={(e) => patch('story', { body: e.target.value })} />
            </Field>
            <LinkFields label="Button" value={home.story.cta} onChange={(v) => patch('story', { cta: v })} />
          </div>
          <ImageField label="Image" value={home.story.image} onChange={(url) => patch('story', { image: url || home.story.image })} folder="content/home" />
        </div>
      </Section>

      <Section title="Brand promises">
        <div className="grid gap-3 md:grid-cols-2">
          {home.promises.map((p, i) => (
            <div key={i} className="space-y-2 rounded-2xl bg-body/[0.02] p-4 ring-1 ring-body/[0.08]">
              <input className="a-input" value={p.title} onChange={(e) => setHome((h) => ({ ...h, promises: h.promises.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) }))} placeholder="Title" />
              <input className="a-input" value={p.text} onChange={(e) => setHome((h) => ({ ...h, promises: h.promises.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) }))} placeholder="Text" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Newsletter (footer)">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Title">
            <input className="a-input" value={home.newsletter.title} onChange={(e) => patch('newsletter', { title: e.target.value })} />
          </Field>
          <Field label="Text">
            <input className="a-input" value={home.newsletter.text} onChange={(e) => patch('newsletter', { text: e.target.value })} />
          </Field>
        </div>
      </Section>

      <div className="a-card sticky bottom-3 z-20 p-4 backdrop-blur-xl">
        <SaveBar pending={pending} onSave={() => save({ ...home, marquee: home.marquee.map((w) => w.trim()).filter(Boolean) })} onReset={reset} />
      </div>
    </div>
  )
}

export function ContentEditor({
  hero,
  announcement,
  home,
  products,
}: {
  hero: HeroContent
  announcement: AnnouncementContent
  home: HomeContent
  products: { slug: string; name: string }[]
}) {
  const [tab, setTab] = useState<Tab>('hero')
  return (
    <div>
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-body/[0.03] p-1 ring-1 ring-body/[0.08] sm:inline-flex">
        {(
          [
            ['hero', 'Hero'],
            ['announcement', 'Announcement bar'],
            ['sections', 'Homepage sections'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn('h-10 shrink-0 rounded-lg px-4 text-sm transition', tab === value ? 'bg-white text-body shadow-[0_1px_2px_rgba(23,18,31,0.08)] ring-1 ring-plum-300/60' : 'text-silver-700 hover:text-body')}
          >
            {label}
          </button>
        ))}
      </div>
      <div hidden={tab !== 'hero'}>
        <HeroEditor initial={hero} products={products} />
      </div>
      <div hidden={tab !== 'announcement'}>
        <AnnouncementEditor initial={announcement} />
      </div>
      <div hidden={tab !== 'sections'}>
        <SectionsEditor initial={home} />
      </div>
    </div>
  )
}
