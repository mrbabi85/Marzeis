import { getPublishedPosts } from '@/lib/queries'
import { absoluteUrl, brand } from '@/lib/site'

export const revalidate = 3600

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** RSS feed for the Journal. */
export async function GET() {
  const posts = await getPublishedPosts()
  const items = posts
    .map(
      (p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${absoluteUrl(`/journal/${p.slug}`)}</link>
      <guid isPermaLink="true">${absoluteUrl(`/journal/${p.slug}`)}</guid>
      <description>${esc(p.excerpt)}</description>
      ${p.publishedAt ? `<pubDate>${p.publishedAt.toUTCString()}</pubDate>` : ''}
      ${p.coverUrl ? `<enclosure url="${esc(absoluteUrl(p.coverUrl))}" type="image/jpeg" />` : ''}
    </item>`,
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${brand.name} — The Journal</title>
    <link>${absoluteUrl('/journal')}</link>
    <atom:link href="${absoluteUrl('/feed.xml')}" rel="self" type="application/rss+xml" />
    <description>Notes on the art of rest — silk, sleep and scent.</description>
    <language>en-NG</language>
${items}
  </channel>
</rss>`

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
