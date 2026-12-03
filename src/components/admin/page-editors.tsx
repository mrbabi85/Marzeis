'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { resetContent, saveContent } from '@/app/admin/actions/content'
import { MarkdownEditor } from '@/components/admin/markdown-editor'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'
import { IconArrowLeft, IconArrowRight, IconPlus, IconTrash } from '@/components/ui/icons'
import type { FaqContent, PageContent } from '@/lib/content-defaults'

function useBlock(key: string) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  return {
    pending,
    save: (data: unknown) =>
      start(async () => {
        const res = await saveContent(key, data)
        if (!res.ok) return toast({ title: res.error, tone: 'error' })
        toast({ title: res.message ?? 'Saved' })
        router.refresh()
      }),
    reset: () => {
      if (!window.confirm('Restore the original text for this page?')) return
      start(async () => {
        const res = await resetContent(key)
        if (!res.ok) return toast({ title: res.error, tone: 'error' })
        toast({ title: res.message ?? 'Restored' })
        router.refresh()
      })
    },
  }
}

export function PageEditor({ pageKey, initial, path }: { pageKey: string; initial: PageContent; path: string }) {
  const [page, setPage] = useState(initial)
  const { save, reset, pending } = useBlock(`page:${pageKey}`)
  return (
    <div className="space-y-6">
      <Card title="Page details">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Title">
            <input className="a-input" value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} />
          </Field>
          <Field label="Meta description" counter={{ value: page.seoDescription.length, max: 160 }}>
            <input className="a-input" value={page.seoDescription} onChange={(e) => setPage({ ...page, seoDescription: e.target.value })} />
          </Field>
          <Field label="Introduction" className="md:col-span-2">
            <textarea className="a-textarea min-h-20" value={page.intro} onChange={(e) => setPage({ ...page, intro: e.target.value })} />
          </Field>
        </div>
      </Card>
      <Card title="Body" description="Each ## heading becomes a section in the page’s “On this page” index.">
        <MarkdownEditor value={page.body} onChange={(body) => setPage({ ...page, body })} />
      </Card>
      <div className="a-card sticky bottom-3 z-20 flex flex-wrap items-center gap-2 p-4 backdrop-blur-xl">
        <button type="button" onClick={() => save(page)} disabled={pending} className="btn btn-gloss btn-sm">
          <span>{pending ? 'Publishing…' : 'Publish page'}</span>
        </button>
        <button type="button" onClick={reset} disabled={pending} className="btn btn-chrome btn-sm">
          <span>Restore original</span>
        </button>
        <a href={path} target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-plum-700 hover:underline">
          View page ↗
        </a>
      </div>
    </div>
  )
}

export function FaqEditor({ initial }: { initial: FaqContent }) {
  const [faq, setFaq] = useState(initial)
  const { save, reset, pending } = useBlock('page:faq')
  const setItem = (i: number, v: Partial<FaqContent['items'][number]>) => setFaq((f) => ({ ...f, items: f.items.map((x, j) => (j === i ? { ...x, ...v } : x)) }))
  const move = (i: number, dir: -1 | 1) =>
    setFaq((f) => {
      const j = i + dir
      if (j < 0 || j >= f.items.length) return f
      const items = [...f.items]
      ;[items[i], items[j]] = [items[j], items[i]]
      return { ...f, items }
    })

  return (
    <div className="space-y-6">
      <Card title="Page details">
        <div className="grid gap-4">
          <Field label="Title">
            <input className="a-input" value={faq.title} onChange={(e) => setFaq({ ...faq, title: e.target.value })} />
          </Field>
          <Field label="Introduction">
            <textarea className="a-textarea min-h-20" value={faq.intro} onChange={(e) => setFaq({ ...faq, intro: e.target.value })} />
          </Field>
        </div>
      </Card>
      <Card
        title={`Questions (${faq.items.length})`}
        description="Also published as FAQ structured data, so answers can appear directly in Google results."
        actions={
          <button type="button" onClick={() => setFaq((f) => ({ ...f, items: [...f.items, { q: '', a: '' }] }))} className="btn btn-chrome btn-sm">
            <IconPlus size={14} />
            <span>Add question</span>
          </button>
        }
      >
        <div className="space-y-3">
          {faq.items.map((item, i) => (
            <div key={i} className="rounded-2xl bg-body/[0.02] p-4 ring-1 ring-body/[0.08]">
              <div className="flex gap-2">
                <input className="a-input font-medium" value={item.q} onChange={(e) => setItem(i, { q: e.target.value })} placeholder="Question" />
                <button type="button" onClick={() => move(i, -1)} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver-700 hover:bg-body/[0.05]" aria-label="Move up">
                  <IconArrowLeft size={14} className="rotate-90" />
                </button>
                <button type="button" onClick={() => move(i, 1)} className="grid size-11 shrink-0 place-items-center rounded-xl text-silver-700 hover:bg-body/[0.05]" aria-label="Move down">
                  <IconArrowRight size={14} className="rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => setFaq((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }))}
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-silver-700 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove question"
                >
                  <IconTrash size={15} />
                </button>
              </div>
              <textarea className="a-textarea mt-2 min-h-24" value={item.a} onChange={(e) => setItem(i, { a: e.target.value })} placeholder="Answer" />
            </div>
          ))}
        </div>
      </Card>
      <div className="a-card sticky bottom-3 z-20 flex flex-wrap items-center gap-2 p-4 backdrop-blur-xl">
        <button
          type="button"
          onClick={() => save({ ...faq, items: faq.items.filter((x) => x.q.trim() && x.a.trim()) })}
          disabled={pending}
          className="btn btn-gloss btn-sm"
        >
          <span>{pending ? 'Publishing…' : 'Publish FAQ'}</span>
        </button>
        <button type="button" onClick={reset} disabled={pending} className="btn btn-chrome btn-sm">
          <span>Restore original</span>
        </button>
        <a href="/faq" target="_blank" rel="noopener noreferrer" className="ml-auto text-xs text-plum-700 hover:underline">
          View FAQ ↗
        </a>
      </div>
    </div>
  )
}
