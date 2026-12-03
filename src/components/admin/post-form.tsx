'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deletePost, savePost } from '@/app/admin/actions/posts'
import { Segmented } from '@/components/admin/controls'
import { ImageField } from '@/components/admin/image-field'
import { MarkdownEditor } from '@/components/admin/markdown-editor'
import { useToast } from '@/components/admin/toast'
import { Card, Field } from '@/components/admin/ui'
import { IconExternal } from '@/components/ui/icons'
import { slugify } from '@/lib/utils'

export type EditorPost = {
  id: string
  title: string
  slug: string
  excerpt: string
  coverUrl: string | null
  body: string
  status: 'draft' | 'published'
  authorName: string
  seoTitle: string | null
  seoDescription: string | null
}

export function PostForm({ post, defaultAuthor }: { post?: EditorPost; defaultAuthor: string }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [title, setTitle] = useState(post?.title ?? '')
  const [slug, setSlug] = useState(post?.slug ?? '')
  const [touched, setTouched] = useState(Boolean(post))
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '')
  const [cover, setCover] = useState(post?.coverUrl ?? '')
  const [body, setBody] = useState(post?.body ?? '')
  const [status, setStatus] = useState<'draft' | 'published'>(post?.status ?? 'draft')
  const [author, setAuthor] = useState(post?.authorName ?? defaultAuthor)
  const [seoTitle, setSeoTitle] = useState(post?.seoTitle ?? '')
  const [seoDescription, setSeoDescription] = useState(post?.seoDescription ?? '')

  useEffect(() => {
    if (!touched) setSlug(slugify(title))
  }, [title, touched])

  const submit = (nextStatus?: 'draft' | 'published') =>
    start(async () => {
      const res = await savePost({
        id: post?.id,
        title,
        slug: slugify(slug || title),
        excerpt,
        coverUrl: cover || null,
        body,
        status: nextStatus ?? status,
        authorName: author,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
      })
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      if (nextStatus) setStatus(nextStatus)
      toast({ title: res.message ?? 'Saved' })
      if (!post) router.replace(`/admin/journal/${res.id}`)
      else router.refresh()
    })

  const remove = () => {
    if (!post || !window.confirm(`Delete “${post.title}”?`)) return
    start(async () => {
      const res = await deletePost(post.id)
      if (!res.ok) return toast({ title: res.error, tone: 'error' })
      toast({ title: 'Story deleted' })
      router.push('/admin/journal')
    })
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <Card title="Story">
          <div className="grid gap-4">
            <Field label="Title">
              <input className="a-input h-12 font-display text-xl" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="The Quiet Science of Mulberry Silk" />
            </Field>
            <Field label="Page address" hint={`/journal/${slug || '…'}`}>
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
            <Field label="Excerpt" counter={{ value: excerpt.length, max: 320 }} hint="Shown on the Journal page and in search results.">
              <textarea className="a-textarea min-h-20" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
            </Field>
          </div>
        </Card>
        <Card title="Body">
          <MarkdownEditor value={body} onChange={setBody} minHeight="32rem" />
        </Card>
        <Card title="Search appearance">
          <div className="grid gap-4">
            <Field label="SEO title" counter={{ value: seoTitle.length, max: 60 }}>
              <input className="a-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder={title} />
            </Field>
            <Field label="Meta description" counter={{ value: seoDescription.length, max: 160 }}>
              <textarea className="a-textarea min-h-20" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder={excerpt} />
            </Field>
          </div>
        </Card>
      </div>
      <aside className="space-y-6 xl:sticky xl:top-8 xl:self-start">
        <Card title="Publishing">
          <Segmented value={status} onChange={setStatus} options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]} />
          <Field label="Author" className="mt-4">
            <input className="a-input" value={author} onChange={(e) => setAuthor(e.target.value)} />
          </Field>
          <div className="mt-5 space-y-2">
            <button type="button" onClick={() => submit()} disabled={pending} className="btn btn-gloss btn-sm w-full">
              <span>{pending ? 'Saving…' : post ? 'Save story' : 'Create story'}</span>
            </button>
            {status === 'draft' && (
              <button type="button" onClick={() => submit('published')} disabled={pending} className="btn btn-chrome btn-sm w-full">
                <span>Save &amp; publish</span>
              </button>
            )}
            {post?.status === 'published' && (
              <a href={`/journal/${post.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-chrome btn-sm w-full">
                <IconExternal size={14} />
                <span>View story</span>
              </a>
            )}
            {post && (
              <button type="button" onClick={remove} disabled={pending} className="btn btn-danger btn-sm w-full">
                <span>Delete story</span>
              </button>
            )}
          </div>
        </Card>
        <Card title="Cover image">
          <ImageField label="Cover" value={cover} onChange={setCover} folder="journal" hint="Landscape works best — at least 1800px wide." />
        </Card>
      </aside>
    </div>
  )
}
