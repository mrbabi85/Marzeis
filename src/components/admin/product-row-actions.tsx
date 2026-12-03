'use client'

import { useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { deleteProduct, duplicateProduct, setProductFeatured, setProductStatus } from '@/app/admin/actions/products'
import { useToast } from '@/components/admin/toast'
import { IconCopy, IconEdit, IconEye, IconEyeOff, IconStar, IconTrash } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

export function ProductRowActions({
  id,
  name,
  status,
  featured,
}: {
  id: string
  name: string
  status: 'draft' | 'published' | 'archived'
  featured: boolean
}) {
  const [pending, start] = useTransition()
  const router = useRouter()
  const toast = useToast()

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string; id?: string }>, after?: (id?: string) => void) =>
    start(async () => {
      const res = await fn()
      if (!res.ok) return toast({ title: res.error ?? 'Something went wrong', tone: 'error' })
      toast({ title: res.message ?? 'Done' })
      after ? after(res.id) : router.refresh()
    })

  const btn = 'grid size-8 place-items-center rounded-lg text-silver-700 transition hover:bg-body/[0.055] hover:text-body disabled:opacity-40'

  return (
    <div className={cn('flex items-center justify-end gap-0.5', pending && 'pointer-events-none opacity-50')}>
      <button type="button" className={cn(btn, featured && 'text-plum-700')} title={featured ? 'Remove from featured' : 'Feature on homepage'} onClick={() => run(() => setProductFeatured(id, !featured))}>
        <IconStar size={15} className={featured ? 'fill-current' : undefined} />
      </button>
      <button
        type="button"
        className={btn}
        title={status === 'published' ? 'Unpublish' : 'Publish'}
        onClick={() => run(() => setProductStatus(id, status === 'published' ? 'draft' : 'published'))}
      >
        {status === 'published' ? <IconEyeOff size={15} /> : <IconEye size={15} />}
      </button>
      <button type="button" className={btn} title="Duplicate" onClick={() => run(() => duplicateProduct(id), (newId) => router.push(`/admin/products/${newId}`))}>
        <IconCopy size={15} />
      </button>
      <Link href={`/admin/products/${id}`} className={btn} title="Edit">
        <IconEdit size={15} />
      </Link>
      <button
        type="button"
        className={cn(btn, 'hover:bg-rose-50 hover:text-rose-600')}
        title="Delete"
        onClick={() => {
          if (window.confirm(`Delete “${name}” permanently?`)) run(() => deleteProduct(id))
        }}
      >
        <IconTrash size={15} />
      </button>
    </div>
  )
}
