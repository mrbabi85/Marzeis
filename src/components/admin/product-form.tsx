'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { marked } from 'marked'
import { deleteProduct, saveProduct, type ProductPayload } from '@/app/admin/actions/products'
import { Segmented, Toggle } from '@/components/admin/controls'
import { MediaManager, type MediaDraft } from '@/components/admin/media-manager'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'
import { IconExternal, IconPlus, IconTrash } from '@/components/ui/icons'
import type { ProductDetails } from '@/db/schema'
import { DEPARTMENT_LABELS, DEPARTMENTS, type Department } from '@/lib/departments'
import { cn, formatMoney, plainText, slugify, truncate } from '@/lib/utils'

type Dept = Department
type Status = 'draft' | 'published' | 'archived'

export type EditorProduct = {
  id: string
  name: string
  slug: string
  department: Dept
  categoryId: string | null
  tagline: string
  description: string
  price: number
  compareAtPrice: number | null
  stock: number
  sku: string | null
  status: Status
  featured: boolean
  isNew: boolean
  badge: string | null
  details: ProductDetails
  seoTitle: string | null
  seoDescription: string | null
  media: { id: string; url: string; type: 'image' | 'video'; alt: string; posterUrl: string | null; width: number | null; height: number | null }[]
  variants: { id: string; name: string; price: number | null; stock: number; sku: string | null }[]
}

type VariantDraft = { key: string; id?: string; name: string; price: string; stock: string; sku: string }

const toNaira = (minor: number | null | undefined) => (minor == null ? '' : String(minor / 100))
const toMinor = (s: string) => {
  const n = parseFloat(s.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
const toInt = (s: string) => {
  const n = parseInt(s.replace(/[^0-9]/g, ''), 10)
  return Number.isFinite(n) ? n : 0
}
const joinList = (a?: string[]) => (a ?? []).join(', ')
const splitList = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)
const joinLines = (a?: string[]) => (a ?? []).join('\n')
const splitLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
const opt = (s: string) => s.trim() || undefined
const optArr = (a: string[]) => (a.length ? a : undefined)

const PRESETS: Record<Dept, string[][]> = {
  bedding: [
    ['Queen', 'King', 'Super King'],
    ['Standard', 'King'],
  ],
  perfume: [
    ['50 ml', '100 ml'],
    ['30 ml', '50 ml', '100 ml'],
  ],
  chai: [
    ['100 g', '250 g'],
    ['Tin', 'Refill pouch'],
  ],
}

const DETAILS_TITLE: Record<Dept, string> = {
  bedding: 'Materials & specifications',
  perfume: 'Fragrance profile',
  chai: 'Blend & brewing',
}

export function ProductForm({
  product,
  categories,
  currency,
}: {
  product?: EditorProduct
  categories: { id: string; name: string; department: Dept }[]
  currency: string
}) {
  const router = useRouter()
  const toast = useToast()
  const [pending, startTransition] = useTransition()
  const d = product?.details ?? {}

  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [department, setDepartment] = useState<Dept>(product?.department ?? 'bedding')
  const [categoryId, setCategoryId] = useState<string | null>(product?.categoryId ?? null)
  const [tagline, setTagline] = useState(product?.tagline ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [preview, setPreview] = useState(false)
  const [price, setPrice] = useState(toNaira(product?.price))
  const [compareAt, setCompareAt] = useState(toNaira(product?.compareAtPrice))
  const [stock, setStock] = useState(String(product?.stock ?? 0))
  const [sku, setSku] = useState(product?.sku ?? '')
  const [status, setStatus] = useState<Status>(product?.status ?? 'draft')
  const [featured, setFeatured] = useState(product?.featured ?? false)
  const [isNew, setIsNew] = useState(product?.isNew ?? true)
  const [badge, setBadge] = useState(product?.badge ?? '')
  const [details, setDetails] = useState({
    top: joinList(d.notes?.top),
    heart: joinList(d.notes?.heart),
    base: joinList(d.notes?.base),
    concentration: d.concentration ?? '',
    family: d.family ?? '',
    longevity: d.longevity ?? '',
    sillage: d.sillage ?? '',
    material: d.material ?? '',
    threadCount: d.threadCount ?? '',
    weave: d.weave ?? '',
    dimensions: d.dimensions ?? '',
    colours: joinList(d.colours),
    blend: d.blend ?? '',
    ingredients: joinList(d.ingredients),
    caffeine: d.caffeine ?? '',
    netWeight: d.netWeight ?? '',
    servings: d.servings ?? '',
    origin: d.origin ?? '',
    brewing: joinLines(d.brewing),
    highlights: joinLines(d.highlights),
    care: joinLines(d.care),
  })
  const [variants, setVariants] = useState<VariantDraft[]>(
    product?.variants.map((v) => ({ key: v.id, id: v.id, name: v.name, price: toNaira(v.price), stock: String(v.stock), sku: v.sku ?? '' })) ?? [],
  )
  const [media, setMedia] = useState<MediaDraft[]>(
    product?.media.map((m) => ({ key: m.id, url: m.url, type: m.type, alt: m.alt, posterUrl: m.posterUrl, width: m.width, height: m.height })) ?? [],
  )
  const [seoTitle, setSeoTitle] = useState(product?.seoTitle ?? '')
  const [seoDescription, setSeoDescription] = useState(product?.seoDescription ?? '')

  const snapshot = JSON.stringify([name, slug, department, categoryId, tagline, description, price, compareAt, stock, sku, status, featured, isNew, badge, details, variants, media.map((m) => [m.url, m.alt]), seoTitle, seoDescription])
  const [baseline] = useState(snapshot)
  const dirty = snapshot !== baseline
  const uploading = media.some((m) => m.progress !== undefined)
  const deptCategories = categories.filter((c) => c.department === department)
  const setDetail = (key: keyof typeof details) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDetails((s) => ({ ...s, [key]: e.target.value }))

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name))
  }, [name, slugTouched])

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const payload = (): ProductPayload => {
    const shared = { highlights: optArr(splitLines(details.highlights)), care: optArr(splitLines(details.care)) }
    const hasNotes = details.top || details.heart || details.base
    const byDepartment: Record<Dept, ProductDetails> = {
      perfume: {
        notes: hasNotes ? { top: splitList(details.top), heart: splitList(details.heart), base: splitList(details.base) } : undefined,
        concentration: opt(details.concentration),
        family: opt(details.family),
        longevity: opt(details.longevity),
        sillage: opt(details.sillage),
      },
      bedding: {
        material: opt(details.material),
        threadCount: opt(details.threadCount),
        weave: opt(details.weave),
        dimensions: opt(details.dimensions),
        colours: optArr(splitList(details.colours)),
      },
      chai: {
        blend: opt(details.blend),
        ingredients: optArr(splitList(details.ingredients)),
        caffeine: opt(details.caffeine),
        netWeight: opt(details.netWeight),
        servings: opt(details.servings),
        origin: opt(details.origin),
        brewing: optArr(splitLines(details.brewing)),
      },
    }
    return {
      id: product?.id,
      name: name.trim(),
      slug: slugify(slug),
      department,
      categoryId: deptCategories.some((c) => c.id === categoryId) ? categoryId : null,
      tagline: tagline.trim(),
      description,
      price: toMinor(price),
      compareAtPrice: compareAt.trim() ? toMinor(compareAt) : null,
      stock: toInt(stock),
      sku: sku.trim() || null,
      status,
      featured,
      isNew,
      badge: badge.trim() || null,
      details: { ...byDepartment[department], ...shared },
      seoTitle: seoTitle.trim() || null,
      seoDescription: seoDescription.trim() || null,
      media: media
        .filter((m) => !m.error && m.progress === undefined && !m.url.startsWith('blob:'))
        .map(({ url, type, alt, posterUrl, width, height }) => ({ url, type, alt: alt.trim(), posterUrl, width, height })),
      variants: variants
        .filter((v) => v.name.trim())
        .map((v) => ({ id: v.id, name: v.name.trim(), price: v.price.trim() ? toMinor(v.price) : null, stock: toInt(v.stock), sku: v.sku.trim() || null })),
    }
  }

  const submit = (nextStatus?: Status) => {
    if (uploading) {
      toast({ title: 'Uploads are still in progress', description: 'Save once every file has finished.', tone: 'error' })
      return
    }
    const data = payload()
    if (nextStatus) data.status = nextStatus
    startTransition(async () => {
      const res = await saveProduct(data)
      if (!res.ok) {
        toast({ title: res.error, tone: 'error' })
        return
      }
      toast({ title: res.message ?? 'Saved', description: data.status === 'published' ? 'Live on the storefront.' : undefined })
      const totalStock = data.variants.length ? data.variants.reduce((sum, v) => sum + v.stock, 0) : data.stock
      if (data.status === 'published' && totalStock === 0) {
        toast({ title: 'Heads up: stock is 0', description: 'This piece shows as sold out until you add stock.', tone: 'error' })
      }
      if (!product) router.replace(`/admin/products/${res.id}`)
      else router.refresh()
    })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onDelete = () => {
    if (!product || !window.confirm(`Delete “${product.name}” permanently? This also removes its uploaded media.`)) return
    startTransition(async () => {
      const res = await deleteProduct(product.id)
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: 'Product deleted' })
      router.push('/admin/products')
    })
  }

  const addVariant = (nameValue = '') => setVariants((v) => [...v, { key: crypto.randomUUID(), name: nameValue, price: '', stock: '0', sku: '' }])
  const updateVariant = (key: string, patch: Partial<VariantDraft>) => setVariants((list) => list.map((v) => (v.key === key ? { ...v, ...patch } : v)))

  const previewHtml = useMemo(() => (preview ? (marked.parse(description, { async: false }) as string) : ''), [preview, description])
  const serpTitle = seoTitle || `${name || 'Product name'}${tagline ? ` — ${tagline}` : ''} · Marzeis`
  const serpDescription = seoDescription || truncate(plainText(description), 158) || 'Add a description to see a preview.'
  const variantStock = variants.reduce((s, v) => s + toInt(v.stock), 0)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className="grid gap-6 pb-24 xl:grid-cols-[minmax(0,1fr)_21rem] xl:pb-0"
    >
      <div className="min-w-0 space-y-6">
        <Card title="The essentials">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" className="md:col-span-2">
              <input className="a-input h-12 text-base" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Amethyst Nocturne" required />
            </Field>
            <Field label="Page address" hint={<>marzeis.com/product/<span className="text-silver-800">{slug || '…'}</span></>}>
              <input
                className="a-input font-mono text-[0.82rem]"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                }}
                onBlur={() => setSlug((s) => slugify(s))}
              />
            </Field>
            <Field label="Tagline" counter={{ value: tagline.length, max: 200 }}>
              <input className="a-input" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Violet, black plum & smoked amber" />
            </Field>
            <div className="md:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="a-label mb-0">Description</span>
                <Segmented
                  value={preview ? 'preview' : 'write'}
                  onChange={(v) => setPreview(v === 'preview')}
                  options={[
                    { value: 'write', label: 'Write' },
                    { value: 'preview', label: 'Preview' },
                  ]}
                  className="w-44"
                />
              </div>
              {preview ? (
                <div className="a-prose min-h-60 rounded-[0.85rem] bg-body/[0.03] p-4 ring-1 ring-body/10" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              ) : (
                <textarea className="a-textarea min-h-60" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell the story of this piece…" />
              )}
              <p className="mt-1.5 text-xs text-silver-600">Markdown supported — **bold**, *italic*, a blank line starts a new paragraph, “- ” starts a list.</p>
            </div>
          </div>
        </Card>

        <Card title="Media" description="Images and videos. Drag to reorder — the first becomes the cover. Videos play silently on the product page and on hover in the catalogue.">
          <MediaManager media={media} setMedia={setMedia} folder={`products/${slugify(slug) || 'new'}`} />
        </Card>

        <Card title="Pricing & inventory">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={`Price (${currency})`} hint={price ? formatMoney(toMinor(price), currency) : 'Base price'}>
              <input className="a-input tabular-nums" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="95000" required />
            </Field>
            <Field label="Compare-at price" hint="Optional — shows as a strikethrough">
              <input className="a-input tabular-nums" inputMode="decimal" value={compareAt} onChange={(e) => setCompareAt(e.target.value)} placeholder="—" />
            </Field>
            <Field label="Stock" hint={variants.length ? `Tracked per option (${variantStock} total)` : 'Units available'}>
              <input className="a-input tabular-nums" inputMode="numeric" value={variants.length ? String(variantStock) : stock} onChange={(e) => setStock(e.target.value)} disabled={variants.length > 0} />
            </Field>
            <Field label="SKU">
              <input className="a-input font-mono text-[0.82rem]" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="MZ-EX-AMN" />
            </Field>
          </div>
        </Card>

        <Card
          title="Options"
          description="Sizes, volumes, colours or scents. Each option can carry its own price and stock."
          actions={
            <button type="button" onClick={() => addVariant()} className="btn btn-chrome btn-sm">
              <IconPlus size={14} />
              <span>Add option</span>
            </button>
          }
        >
          {variants.length === 0 ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-silver-600">No options — this piece is sold as a single item.</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS[department].map((set) => (
                  <button
                    key={set.join()}
                    type="button"
                    onClick={() => set.forEach((n) => addVariant(n))}
                    className="rounded-full border border-body/12 px-3 py-1.5 text-xs text-silver-800 transition hover:border-plum-500/50 hover:text-body"
                  >
                    + {set.join(' / ')}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="hidden grid-cols-[1.5fr_1fr_0.7fr_1fr_2.5rem] gap-2 px-1 md:grid">
                {['Option', `Price (${currency})`, 'Stock', 'SKU', ''].map((h) => (
                  <span key={h} className="a-label mb-0">
                    {h}
                  </span>
                ))}
              </div>
              {variants.map((v) => (
                <div key={v.key} className="grid grid-cols-2 gap-2 rounded-2xl bg-body/[0.02] p-2 ring-1 ring-body/[0.08] md:grid-cols-[1.5fr_1fr_0.7fr_1fr_2.5rem] md:bg-transparent md:p-0 md:ring-0">
                  <input className="a-input col-span-2 md:col-span-1" value={v.name} onChange={(e) => updateVariant(v.key, { name: e.target.value })} placeholder="e.g. King or 100 ml" aria-label="Option name" />
                  <input className="a-input tabular-nums" inputMode="decimal" value={v.price} onChange={(e) => updateVariant(v.key, { price: e.target.value })} placeholder={price || 'Base price'} aria-label="Option price" />
                  <input className="a-input tabular-nums" inputMode="numeric" value={v.stock} onChange={(e) => updateVariant(v.key, { stock: e.target.value })} aria-label="Option stock" />
                  <input className="a-input font-mono text-[0.8rem]" value={v.sku} onChange={(e) => updateVariant(v.key, { sku: e.target.value })} placeholder="SKU" aria-label="Option SKU" />
                  <button type="button" onClick={() => setVariants((list) => list.filter((x) => x.key !== v.key))} className="grid h-[2.85rem] place-items-center rounded-[0.85rem] text-silver-600 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove option">
                    <IconTrash size={16} />
                  </button>
                </div>
              ))}
              <p className="pt-1 text-xs text-silver-600">Leave an option’s price blank to use the base price.</p>
            </div>
          )}
        </Card>

        <Card title={DETAILS_TITLE[department]}>
          {department === 'chai' ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Blend">
                <input className="a-input" value={details.blend} onChange={setDetail('blend')} placeholder="Masala chai · loose-leaf black tea" />
              </Field>
              <Field label="Ingredients" hint="Comma separated">
                <input className="a-input" value={details.ingredients} onChange={setDetail('ingredients')} placeholder="Black tea, cardamom, ginger, cinnamon" />
              </Field>
              <Field label="Caffeine">
                <input className="a-input" value={details.caffeine} onChange={setDetail('caffeine')} placeholder="Medium" />
              </Field>
              <Field label="Net weight">
                <input className="a-input" value={details.netWeight} onChange={setDetail('netWeight')} placeholder="250 g" />
              </Field>
              <Field label="Servings">
                <input className="a-input" value={details.servings} onChange={setDetail('servings')} placeholder="About 80 cups" />
              </Field>
              <Field label="Origin">
                <input className="a-input" value={details.origin} onChange={setDetail('origin')} placeholder="Assam, India" />
              </Field>
              <Field label="How to brew" hint="One step per line" className="md:col-span-2">
                <textarea className="a-textarea" value={details.brewing} onChange={setDetail('brewing')} placeholder={'Simmer 1 heaped teaspoon in 150 ml water for 2 minutes\nAdd 100 ml milk and bring to a gentle boil\nSweeten to taste and strain'} />
              </Field>
            </div>
          ) : department === 'perfume' ? (
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Top notes" hint="Comma separated">
                <input className="a-input" value={details.top} onChange={setDetail('top')} placeholder="Bergamot, Pink pepper" />
              </Field>
              <Field label="Heart notes">
                <input className="a-input" value={details.heart} onChange={setDetail('heart')} placeholder="Orris, Rose" />
              </Field>
              <Field label="Base notes">
                <input className="a-input" value={details.base} onChange={setDetail('base')} placeholder="Amber, Vanilla" />
              </Field>
              <Field label="Concentration">
                <input className="a-input" value={details.concentration} onChange={setDetail('concentration')} placeholder="Extrait de Parfum · 22%" />
              </Field>
              <Field label="Olfactive family">
                <input className="a-input" value={details.family} onChange={setDetail('family')} placeholder="Floral Amber" />
              </Field>
              <Field label="Longevity">
                <input className="a-input" value={details.longevity} onChange={setDetail('longevity')} placeholder="10–12 hours" />
              </Field>
              <Field label="Sillage" className="md:col-span-3">
                <input className="a-input" value={details.sillage} onChange={setDetail('sillage')} placeholder="Moderate — close and enveloping" />
              </Field>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Material">
                <input className="a-input" value={details.material} onChange={setDetail('material')} placeholder="100% mulberry silk, 6A grade" />
              </Field>
              <Field label="Thread count">
                <input className="a-input" value={details.threadCount} onChange={setDetail('threadCount')} placeholder="800" />
              </Field>
              <Field label="Weave">
                <input className="a-input" value={details.weave} onChange={setDetail('weave')} placeholder="Sateen" />
              </Field>
              <Field label="Colours" hint="Comma separated">
                <input className="a-input" value={details.colours} onChange={setDetail('colours')} placeholder="Pearl, Silver" />
              </Field>
              <Field label="Dimensions / contents" className="md:col-span-2">
                <input className="a-input" value={details.dimensions} onChange={setDetail('dimensions')} placeholder="Duvet cover, fitted sheet and 2 pillowcases" />
              </Field>
            </div>
          )}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Highlights" hint="One per line">
              <textarea className="a-textarea" value={details.highlights} onChange={setDetail('highlights')} />
            </Field>
            <Field label="Care" hint="One per line">
              <textarea className="a-textarea" value={details.care} onChange={setDetail('care')} />
            </Field>
          </div>
        </Card>

        <Card title="Search appearance" description="How this piece appears on Google and when shared. Leave blank to generate automatically.">
          <div className="rounded-2xl bg-white p-5 text-left ring-1 ring-body/10">
            <p className="truncate text-[0.8rem] text-[#202124]">marzeis · product › {slug || '…'}</p>
            <p className="mt-1 truncate text-[1.15rem] leading-snug text-[#1a0dab]">{serpTitle}</p>
            <p className="mt-1 line-clamp-2 text-[0.86rem] leading-relaxed text-[#4d5156]">{serpDescription}</p>
          </div>
          <div className="mt-4 grid gap-4">
            <Field label="SEO title" counter={{ value: seoTitle.length, max: 60 }}>
              <input className="a-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
            </Field>
            <Field label="Meta description" counter={{ value: seoDescription.length, max: 160 }}>
              <textarea className="a-textarea min-h-20" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
            </Field>
          </div>
        </Card>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-8 xl:self-start">
        <Card title="Visibility">
          <Segmented
            value={status}
            onChange={setStatus}
            options={[
              { value: 'draft', label: 'Draft' },
              { value: 'published', label: 'Live' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
          <div className="mt-5 space-y-3 border-t border-body/[0.08] pt-5">
            <Toggle checked={featured} onChange={setFeatured} label="Featured" description="Shown in the homepage carousel" />
            <Toggle checked={isNew} onChange={setIsNew} label="New arrival" description="Appears under “New in”" />
          </div>
          <Field label="Badge" className="mt-5" hint="Optional label on the product image">
            <input className="a-input" value={badge} onChange={(e) => setBadge(e.target.value)} maxLength={24} placeholder="e.g. Limited" />
          </Field>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['New', 'Signature', 'Limited', 'Bestseller', 'Gift'].map((b) => (
              <button key={b} type="button" onClick={() => setBadge(b)} className="rounded-full bg-body/[0.045] px-2.5 py-1 text-[0.7rem] text-silver-700 hover:text-body">
                {b}
              </button>
            ))}
          </div>
        </Card>

        <Card title="Organisation">
          <span className="a-label">Department</span>
          <Segmented
            value={department}
            onChange={(v) => {
              setDepartment(v)
              if (!categories.some((c) => c.id === categoryId && c.department === v)) setCategoryId(null)
            }}
            options={DEPARTMENTS.map((value) => ({ value, label: DEPARTMENT_LABELS[value] }))}
          />
          <Field label="Category" className="mt-4">
            <select className="a-select" value={categoryId ?? ''} onChange={(e) => setCategoryId(e.target.value || null)}>
              <option value="">Uncategorised</option>
              {deptCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Link href="/admin/categories" className="mt-2 inline-block text-xs text-plum-700 hover:underline">
            Manage categories
          </Link>
        </Card>

        <div className="a-card fixed inset-x-3 bottom-3 z-30 space-y-2 p-3 backdrop-blur-xl xl:static xl:space-y-3 xl:p-5">
          <div className="flex gap-2 xl:flex-col">
            <button type="submit" disabled={pending || uploading} className="btn btn-gloss btn-sm flex-1 xl:h-12 xl:w-full xl:flex-none">
              <span>{pending ? 'Saving…' : product ? 'Save changes' : 'Create product'}</span>
            </button>
            {status !== 'published' && (
              <button type="button" onClick={() => submit('published')} disabled={pending || uploading} className="btn btn-chrome btn-sm flex-1 xl:w-full xl:flex-none">
                <span>Save &amp; publish</span>
              </button>
            )}
          </div>
          <div className="hidden space-y-2 xl:block">
            {product && product.status === 'published' && (
              <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-chrome btn-sm w-full">
                <IconExternal size={14} />
                <span>View on store</span>
              </a>
            )}
            {product && (
              <button type="button" onClick={onDelete} disabled={pending} className="btn btn-danger btn-sm w-full">
                <span>Delete product</span>
              </button>
            )}
          </div>
          <p className={cn('text-center text-[0.7rem]', dirty ? 'text-amber-700' : 'text-silver-600')}>
            {uploading ? 'Uploading media…' : dirty ? 'Unsaved changes' : 'All changes saved'} <span className="hidden text-silver-600 xl:inline">· ⌘S</span>
          </p>
        </div>
      </aside>
    </form>
  )
}
