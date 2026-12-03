import 'server-only'
import { Marked } from 'marked'
import { slugify } from './utils'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const safeUrl = (href: string) => (/^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(href.trim()) ? href.trim() : '#')

/**
 * Markdown for team-authored content. Raw HTML is escaped and link/image URLs are restricted
 * to safe protocols, so a compromised account can never inject script into the storefront.
 * Headings receive stable ids for tables of contents and deep links.
 */
const md = new Marked({ gfm: true, breaks: false, async: false })

md.use({
  renderer: {
    html(token) {
      return escapeHtml(token.text)
    },
    heading(token) {
      const text = this.parser.parseInline(token.tokens)
      const id = slugify(token.text)
      return `<h${token.depth} id="${id}">${text}</h${token.depth}>\n`
    },
    link(token) {
      const text = this.parser.parseInline(token.tokens)
      const href = safeUrl(token.href)
      const external = /^https?:/i.test(href)
      const title = token.title ? ` title="${escapeHtml(token.title)}"` : ''
      return `<a href="${escapeHtml(href)}"${title}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}</a>`
    },
    image(token) {
      return `<img src="${escapeHtml(safeUrl(token.href))}" alt="${escapeHtml(token.text)}" loading="lazy" decoding="async" />`
    },
  },
})

export function renderMarkdown(source: string | null | undefined) {
  return md.parse(source ?? '') as string
}

/** Level-two headings, for an "On this page" index. */
export function extractHeadings(source: string | null | undefined) {
  return (source ?? '')
    .split('\n')
    .filter((line) => /^##\s+/.test(line))
    .map((line) => {
      const text = line.replace(/^##\s+/, '').replace(/[*_`]/g, '').trim()
      return { id: slugify(text), text }
    })
}
