'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteCategory, saveCategory } from '@/app/admin/actions/categories'
import { Segmented } from '@/components/admin/controls'
import { MediaManager, type MediaDraft } from '@/components/admin/media-manager'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'
import { IconEdit, IconExternal, IconPlus, IconTrash } from '@/components/ui/icons'
import { DEPARTMENT_LABELS, DEPARTMENTS, type Department } from '@/lib/departments'
import { slugify } from '@/lib/utils'

type Dept = Department
export type CategoryRow = { id: string; name: string; slug: string; department: Dept; description: string; imageUrl: string | null; sortOrder: number; count: number }

function CategoryEditor({ initial, onDone }: { initial?: CategoryRow; onDone: () => void }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [name, setName] = useState(initial?.name ?? '')
  const [slug, setSlug] = useState(initial?.slug ?? '')
  const [touched, setTouched] = useState(Boolean(initial))
  const [department, setDepartment] = useState<Dept>(initial?.department ?? 'bedding')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0))
  const [image, setImage] = useState<MediaDraft[]>(
    initial?.imageUrl ? [{ key: 'img', url: initial.imageUrl, type: 'image', alt: '', posterUrl: null, width: null, height: null }] : [],
  )

  const save = () => {
    if (image.some((m) => m.progress !== undefined)) return toast({ title: 'Wait for the upload to finish', tone: 'error' })
    start(async () => {
      const res = await saveCategory({
        id: initial?.id,
        name,
        slug: slugify(slug || name),
        department,
        description,
        imageUrl: image.find((m) => !m.error && !m.url.startsWith('blob:'))?.url ?? null,
        sortOrder: parseInt(sortOrder, 10) || 0,
      })
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: res.message ?? 'Saved' })
      onDone()
      router.refresh()
    })
  }

  return (
    <div className="grid gap-5 md:grid-cols-[1fr_16rem]">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input
            className="a-input"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!touched) setSlug(slugify(e.target.value))
            }}
            placeholder="e.g. Silk Accessories"
          />
        </Field>
        <Field label="Page address" hint={`/shop/${slug || '…'}`}>
          <input
            className="a-input font-mono text-[0.82rem]"
            value={slug}
            onChange={(e) => {
              setTouched(true)
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
            }}
            onBlur={() => setSlug((s) => slugify(s))}
          />
        </Field>
        <div>
          <span className="a-label">Department</span>
          <Segmented value={department} onChange={setDepartment} options={DEPARTMENTS.map((value) => ({ value, label: DEPARTMENT_LABELS[value] }))} />
        </div>
        <Field label="Display order" hint="Lower numbers appear first">
          <input className="a-input tabular-nums" inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
        </Field>
        <Field label="Description" className="sm:col-span-2" hint="Shown at the top of the category page and used for search engines.">
          <textarea className="a-textarea" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} />
        </Field>
        <div className="flex gap-2 sm:col-span-2">
          <button type="button" onClick={save} disabled={pending} className="btn btn-gloss btn-sm">
            <span>{pending ? 'Saving…' : initial ? 'Save category' : 'Create category'}</span>
          </button>
          <button type="button" onClick={onDone} className="btn btn-chrome btn-sm">
            <span>Cancel</span>
          </button>
        </div>
      </div>
      <div>
        <span className="a-label">Banner image</span>
        <MediaManager media={image} setMedia={setImage} folder="categories" single accept="image/jpeg,image/png,image/webp,image/avif" />
      </div>
    </div>
  )
}

export function CategoryManager({ rows }: { rows: CategoryRow[] }) {
  const router = useRouter()
  const toast = useToast()
  const [editing, setEditing] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const remove = (row: CategoryRow) => {
    if (!window.confirm(`Delete “${row.name}”? ${row.count ? `Its ${row.count} product(s) will become uncategorised.` : ''}`)) return
    start(async () => {
      const res = await deleteCategory(row.id)
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: res.message ?? 'Deleted' })
      router.refresh()
    })
  }

  return (
    <div className="space-y-6">
      {editing === 'new' ? (
        <Card title="New category">
          <CategoryEditor onDone={() => setEditing(null)} />
        </Card>
      ) : (
        <button type="button" onClick={() => setEditing('new')} className="btn btn-gloss btn-sm">
          <IconPlus size={15} />
          <span>New category</span>
        </button>
      )}
      {DEPARTMENTS.map((dept) => (
        <Card key={dept} title={DEPARTMENT_LABELS[dept]} description={`${rows.filter((r) => r.department === dept).length} categories`} bodyClassName="p-0">
          <ul className="divide-y divide-body/[0.08]">
            {!rows.some((r) => r.department === dept) && (
              <li className="px-5 py-4 text-sm text-silver-600 md:px-6">No {DEPARTMENT_LABELS[dept].toLowerCase()} categories yet — use “New category” above.</li>
            )}
            {rows
              .filter((r) => r.department === dept)
              .map((row) => (
                <li key={row.id} className="px-5 py-4 md:px-6">
                  {editing === row.id ? (
                    <CategoryEditor initial={row} onDone={() => setEditing(null)} />
                  ) : (
                    <div className={`flex items-center gap-4 ${pending ? 'opacity-60' : ''}`}>
                      <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-body/[0.045] ring-1 ring-body/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {row.imageUrl && <img src={row.imageUrl} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{row.name}</p>
                        <p className="truncate text-xs text-silver-600">
                          /shop/{row.slug} · {row.count} product{row.count === 1 ? '' : 's'}
                        </p>
                      </div>
                      <a href={`/shop/${row.slug}`} target="_blank" rel="noopener noreferrer" className="grid size-9 place-items-center rounded-lg text-silver-700 hover:bg-body/[0.055] hover:text-body" title="View">
                        <IconExternal size={15} />
                      </a>
                      <button type="button" onClick={() => setEditing(row.id)} className="grid size-9 place-items-center rounded-lg text-silver-700 hover:bg-body/[0.055] hover:text-body" title="Edit">
                        <IconEdit size={15} />
                      </button>
                      <button type="button" onClick={() => remove(row)} className="grid size-9 place-items-center rounded-lg text-silver-700 hover:bg-rose-50 hover:text-rose-600" title="Delete">
                        <IconTrash size={15} />
                      </button>
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </Card>
      ))}
    </div>
  )
}
