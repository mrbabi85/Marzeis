'use client'

import { useMemo, useState } from 'react'
import { marked } from 'marked'
import { Segmented } from '@/components/admin/controls'
import { cn } from '@/lib/utils'

/** Markdown with a side-by-side live preview on wide screens and a toggle on small ones. */
export function MarkdownEditor({ value, onChange, minHeight = '26rem' }: { value: string; onChange: (v: string) => void; minHeight?: string }) {
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  const html = useMemo(() => marked.parse(value, { async: false, gfm: true }) as string, [value])

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-xs text-silver-600">
          Markdown: <code className="text-silver-800">## Heading</code> · <code className="text-silver-800">**bold**</code> · <code className="text-silver-800">*italic*</code> ·{' '}
          <code className="text-silver-800">- list</code> · <code className="text-silver-800">[link](/shop)</code>
        </p>
        <Segmented value={mode} onChange={setMode} options={[{ value: 'write', label: 'Write' }, { value: 'preview', label: 'Preview' }]} className="w-40 shrink-0 xl:hidden" />
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <textarea
          className={cn('a-textarea font-mono text-[0.84rem] leading-relaxed', mode === 'preview' && 'hidden xl:block')}
          style={{ minHeight }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck
        />
        <div
          className={cn('a-prose overflow-y-auto rounded-[0.85rem] bg-body/[0.025] p-5 ring-1 ring-body/[0.1]', mode === 'write' && 'hidden xl:block')}
          style={{ minHeight, maxHeight: '70vh' }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  )
}
