import { getSettings } from '@/lib/content'
import type { Department } from '@/lib/departments'
import { getCatalog } from '@/lib/queries'
import { absoluteUrl, brand } from '@/lib/site'

export const revalidate = 3600

/** Google product taxonomy, already XML-escaped. */
const GOOGLE_CATEGORY: Record<Department, string> = {
  bedding: 'Home &amp; Garden &gt; Linens &amp; Bedding &gt; Bedding',
  perfume: 'Health &amp; Beauty &gt; Personal Care &gt; Cosmetics &gt; Perfume &amp; Cologne',
  chai: 'Food, Beverages &amp; Tobacco &gt; Beverages &gt; Tea &amp; Infusions',
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Google Merchant Center / Meta Commerce product feed (RSS 2.0 with the g: namespace).
 * Submit https://<domain>/products.xml as a scheduled feed.
 */
export async function GET() {
  const [catalog, settings] = await Promise.all([getCatalog(), getSettings()])
  const local = settings.delivery.find((d) => d.id === 'abuja' && d.enabled)

  const items = catalog.flatMap((p) => {
    const images = p.media.filter((m) => m.type === 'image').map((m) => absoluteUrl(m.url))
    const googleCategory = GOOGLE_CATEGORY[p.department]
    const variants = p.variants.length ? p.variants : [{ id: p.id, name: '', price: p.price, stock: p.inStock ? 1 : 0 }]
    return variants.map(
      (v) => `    <item>
      <g:id>${esc(v.id)}</g:id>
      <g:item_group_id>${esc(p.id)}</g:item_group_id>
      <g:title>${esc(v.name ? `${p.name} — ${v.name}` : p.name)}</g:title>
      <g:description>${esc(p.tagline)}</g:description>
      <g:link>${absoluteUrl(`/product/${p.slug}`)}</g:link>
      ${images[0] ? `<g:image_link>${esc(images[0])}</g:image_link>` : ''}
      ${images
        .slice(1, 10)
        .map((img) => `<g:additional_image_link>${esc(img)}</g:additional_image_link>`)
        .join('\n      ')}
      <g:availability>${v.stock > 0 ? 'in_stock' : 'out_of_stock'}</g:availability>
      <g:price>${(v.price / 100).toFixed(2)} ${settings.currency}</g:price>
      <g:brand>${brand.name}</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:product_type>${esc(p.category?.name ?? p.department)}</g:product_type>
      ${v.name ? `<g:size>${esc(v.name)}</g:size>` : ''}
      ${local ? `<g:shipping><g:country>NG</g:country><g:price>${(local.fee / 100).toFixed(2)} ${settings.currency}</g:price></g:shipping>` : ''}
    </item>`,
    )
  })

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${brand.name}</title>
    <link>${absoluteUrl('/')}</link>
    <description>${esc(brand.shortDescription)}</description>
${items.join('\n')}
  </channel>
</rss>`

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
