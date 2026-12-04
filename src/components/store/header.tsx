'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogoInline } from '@/components/brand/logo'
import { Announcement } from '@/components/store/announcement'
import { useCart } from '@/components/store/cart-context'
import { SearchOverlay } from '@/components/store/search-overlay'
import { IconArrowRight, IconArrowUpRight, IconBag, IconClose, IconInstagram, IconMenu, IconSearch, IconTikTok, IconWhatsApp } from '@/components/ui/icons'
import type { Department } from '@/lib/departments'
import { cn, formatMoney, pad2, whatsappLink } from '@/lib/utils'

export type NavCategory = { name: string; slug: string; department: Department; count: number }
export type MegaFeature = { name: string; slug: string; image: string | null; price: number; tagline: string; hasVariants: boolean }
type Dept = Department

type HeaderProps = {
  categories: NavCategory[]
  features: Record<Dept, MegaFeature[]>
  announcement: string[]
  whatsappNumber: string
  instagram: string
  tiktok: string
}

const DEPTS: { key: Dept; label: string; href: string; blurb: string }[] = [
  { key: 'bedding', label: 'Bedding', href: '/shop/bedding', blurb: 'Mulberry silk, 800-thread sateen and stonewashed linen — engineered for deeper sleep.' },
  { key: 'perfume', label: 'Perfume', href: '/shop/perfume', blurb: 'Extraits, eaux de parfum, pillow mists and home fragrance, built in three movements.' },
  { key: 'chai', label: 'Chai', href: '/shop/chai', blurb: 'Spiced and loose-leaf chai blends, steeped slowly — the house ritual for the hours before and after rest.' },
]

const navLink = 'flex h-10 items-center rounded-full px-4 text-[0.7rem] tracking-[0.22em] uppercase transition-colors hover:bg-body/[0.05]'

export function Header({ categories, features, announcement, whatsappNumber, instagram, tiktok }: HeaderProps) {
  const pathname = usePathname()
  const { count, setOpen: openCart, currency } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [mega, setMega] = useState<Dept | null>(null)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [bump, setBump] = useState(false)
  const closeTimer = useRef(0)
  const suppressMega = useRef(0)
  const lastCount = useRef(count)

  useEffect(() => {
    if (count > lastCount.current) {
      setBump(true)
      const t = window.setTimeout(() => setBump(false), 650)
      lastCount.current = count
      return () => window.clearTimeout(t)
    }
    lastCount.current = count
  }, [count])

  useEffect(() => {
    let last = window.scrollY
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        setScrolled(y > 30)
        if (y > last + 8 && y > 420) setHidden(true)
        else if (y < last - 6 || y < 420) setHidden(false)
        last = y
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    setMega(null)
    setMenu(false)
    setSearch(false)
    // The cursor usually still rests on the link that was clicked; don't let the page-veil lifting re-open the menu.
    suppressMega.current = Date.now() + 1600
  }, [pathname])

  useEffect(() => {
    document.documentElement.style.overflow = menu || search ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [menu, search])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMega(null)
        setMenu(false)
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const openMega = (key: Dept) => {
    window.clearTimeout(closeTimer.current)
    if (Date.now() < suppressMega.current) return
    setMega(key)
  }
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setMega(null), 160)
  }

  const hasBar = announcement.length > 0
  const offset = hidden && !mega ? '-translate-y-[calc(100%+0.5rem)]' : scrolled && hasBar ? '-translate-y-9' : 'translate-y-0'

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-body"
      >
        Skip to content
      </a>
      <header className={cn('fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[var(--ease-expo)]', offset)}>
        {hasBar && <Announcement messages={announcement} />}
        <div className="px-3 pt-3 md:px-5" onMouseLeave={scheduleClose}>
          <nav
            aria-label="Primary"
            className="glass-silver frame-plum relative mx-auto flex h-[3.6rem] max-w-[1500px] items-center rounded-full px-1.5 text-body md:h-16 md:px-2.5"
          >
            <div className="flex flex-1 items-center">
              <button
                type="button"
                onClick={() => setMenu(true)}
                className="icon-btn hover:bg-body/[0.06] lg:hidden"
                aria-label="Open menu"
                aria-expanded={menu}
              >
                <IconMenu size={22} />
              </button>
              <ul className="hidden items-center lg:flex">
                {DEPTS.map((d) => (
                  <li key={d.key}>
                    <Link
                      href={d.href}
                      onMouseEnter={() => openMega(d.key)}
                      onFocus={() => openMega(d.key)}
                      onClick={() => {
                        setMega(null)
                        suppressMega.current = Date.now() + 2400
                      }}
                      aria-haspopup="true"
                      aria-expanded={mega === d.key}
                      className={cn(navLink, (mega === d.key || pathname.startsWith(d.href)) && 'bg-body/[0.06]')}
                    >
                      {d.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/shop?sort=new" onMouseEnter={scheduleClose} className={navLink}>
                    New In
                  </Link>
                </li>
                <li className="hidden xl:block">
                  <Link href="/journal" onMouseEnter={scheduleClose} className={cn(navLink, pathname.startsWith('/journal') && 'bg-body/[0.06]')}>
                    Journal
                  </Link>
                </li>
              </ul>
            </div>

            <Link href="/" aria-label="Marzeis — home" className="absolute left-1/2 -translate-x-1/2 rounded-full px-3 py-2">
              <LogoInline tone="ink" className="text-[1.28rem] md:text-[1.5rem]" />
            </Link>

            <div className="flex flex-1 items-center justify-end gap-0.5">
              <button type="button" onClick={() => setSearch(true)} className="icon-btn hover:bg-body/[0.06]" aria-label="Search (Ctrl K)">
                <IconSearch size={20} />
              </button>
              <Link href="/about" className={cn(navLink, 'hidden xl:flex', pathname === '/about' && 'bg-body/[0.06]')}>
                Our Story
              </Link>
              <button
                type="button"
                onClick={() => openCart(true)}
                className="ml-1 flex h-11 items-center gap-2.5 rounded-full pr-1.5 pl-3 transition-colors hover:bg-body/[0.05] sm:pl-4"
                aria-label={`Open bag, ${count} item${count === 1 ? '' : 's'}`}
              >
                <span className="hidden text-[0.7rem] tracking-[0.22em] uppercase sm:inline">Bag</span>
                <span
                  className={cn(
                    'relative grid size-8 place-items-center rounded-full text-[0.7rem] font-medium tabular-nums transition-transform duration-500 ease-[var(--ease-spring)]',
                    count ? 'btn-gloss text-white' : 'bg-body/[0.06]',
                    bump && 'scale-125',
                  )}
                >
                  {count ? count : <IconBag size={16} />}
                </span>
              </button>
            </div>

            {/* Mega menu */}
            <div
              onMouseEnter={() => window.clearTimeout(closeTimer.current)}
              className={cn(
                'absolute inset-x-0 top-[calc(100%+0.6rem)] hidden transition-all duration-500 ease-[var(--ease-expo)] lg:block',
                mega ? 'visible translate-y-0 opacity-100' : 'pointer-events-none invisible -translate-y-2 opacity-0',
              )}
            >
              <div className="glass-silver frame-plum overflow-hidden rounded-[2rem] p-9 text-body">
                {DEPTS.map((d) => (
                  <div key={d.key} hidden={mega !== d.key} className="grid grid-cols-[1.15fr_1fr_1fr] gap-9">
                    <div className="flex flex-col">
                      <p className="eyebrow text-plum-700">{d.label}</p>
                      <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{d.blurb}</p>
                      <ul className="mt-7 space-y-0.5">
                        {categories
                          .filter((c) => c.department === d.key)
                          .map((c, i) => (
                            <li key={c.slug}>
                              <Link href={`/shop/${c.slug}`} className="group/l flex items-baseline gap-4 py-1.5">
                                <span className="micro text-silver-500">{pad2(i + 1)}</span>
                                <span className="font-display text-[1.85rem] leading-none transition-colors duration-300 group-hover/l:text-plum-700">
                                  {c.name}
                                </span>
                                <sup className="micro text-silver-500">{c.count}</sup>
                              </Link>
                            </li>
                          ))}
                      </ul>
                      <Link
                        href={d.href}
                        className="mt-auto inline-flex items-center gap-2 pt-8 text-[0.68rem] tracking-[0.22em] text-silver-700 uppercase transition hover:text-plum-700"
                      >
                        Shop all {d.label.toLowerCase()} <IconArrowRight size={14} />
                      </Link>
                    </div>
                    {features[d.key].length === 0 && (
                      <div className="panel-silver frame-plum col-span-2 flex flex-col justify-center rounded-2xl px-9 py-10">
                        <p className="eyebrow text-plum-700">Coming soon</p>
                        <p className="font-display mt-4 max-w-md text-[2rem] leading-[1.05]">
                          The {d.label.toLowerCase()} collection is being <em className="text-chrome-dark">composed</em>.
                        </p>
                        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                          Ask our concierge to be the first to know when it arrives.
                        </p>
                        <Link
                          href="/contact"
                          className="mt-6 inline-flex items-center gap-2 self-start text-[0.68rem] tracking-[0.22em] text-silver-700 uppercase transition hover:text-plum-700"
                        >
                          Contact the atelier <IconArrowRight size={14} />
                        </Link>
                      </div>
                    )}
                    {features[d.key].map((f) => (
                      <Link key={f.slug} href={`/product/${f.slug}`} className="group/f block">
                        <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-pearl-2">
                          {f.image && (
                            <Image
                              src={f.image}
                              alt=""
                              fill
                              sizes="22vw"
                              className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-expo)] group-hover/f:scale-105"
                            />
                          )}
                          <span className="glass-silver absolute right-3 bottom-3 grid size-10 place-items-center rounded-full text-body transition-transform duration-500 group-hover/f:rotate-45">
                            <IconArrowUpRight size={16} />
                          </span>
                        </span>
                        <span className="mt-3 flex items-baseline justify-between gap-3">
                          <span className="font-display text-xl">{f.name}</span>
                          <span className="micro text-muted">
                            {f.hasVariants ? 'From ' : ''}
                            {formatMoney(f.price, currency)}
                          </span>
                        </span>
                        <span className="mt-1 block truncate text-xs text-muted">{f.tagline}</span>
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </nav>
        </div>
      </header>

      <MobileMenu
        open={menu}
        onClose={() => setMenu(false)}
        categories={categories}
        whatsappNumber={whatsappNumber}
        instagram={instagram}
        tiktok={tiktok}
        onSearch={() => {
          setMenu(false)
          setSearch(true)
        }}
      />
      <SearchOverlay open={search} onClose={() => setSearch(false)} currency={currency} />
    </>
  )
}

function MobileMenu({
  open,
  onClose,
  categories,
  whatsappNumber,
  instagram,
  tiktok,
  onSearch,
}: {
  open: boolean
  onClose: () => void
  categories: NavCategory[]
  whatsappNumber: string
  instagram: string
  tiktok: string
  onSearch: () => void
}) {
  const primary = [
    { label: 'Bedding', href: '/shop/bedding', dept: 'bedding' as Dept },
    { label: 'Perfume', href: '/shop/perfume', dept: 'perfume' as Dept },
    { label: 'Chai', href: '/shop/chai', dept: 'chai' as Dept },
    { label: 'New In', href: '/shop?sort=new' },
    { label: 'Journal', href: '/journal' },
    { label: 'Our Story', href: '/about' },
  ]
  const secondary = [
    { label: 'Track an order', href: '/track-order' },
    { label: 'Shipping & Returns', href: '/shipping-returns' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Contact', href: '/contact' },
  ]
  const stagger = (i: number) => ({ transitionDelay: open ? `${220 + i * 55}ms` : '0ms' })
  const item = cn('transition-all duration-700 ease-[var(--ease-expo)]', open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0')

  return (
    <div className={cn('fixed inset-0 z-[60] lg:hidden', open ? 'visible' : 'invisible delay-700')} aria-hidden={!open} role="dialog" aria-modal="true" aria-label="Menu">
      <div
        className={cn(
          'surface-silver absolute inset-0 overflow-hidden text-body transition-[clip-path] duration-[850ms] ease-[var(--ease-quint)]',
          open ? '[clip-path:circle(160%_at_2.2rem_2.4rem)]' : '[clip-path:circle(0%_at_2.2rem_2.4rem)]',
        )}
      >
        <div className="rule-plum absolute inset-x-0 top-0" />
        <div className="relative flex h-full flex-col overflow-y-auto px-5 pt-5 pb-8">
          <div className="flex items-center justify-between">
            <LogoInline tone="ink" className="text-[1.3rem]" />
            <div className="flex gap-2">
              <button type="button" onClick={onSearch} className="icon-btn border border-body/15 bg-white/60" aria-label="Search">
                <IconSearch size={18} />
              </button>
              <button type="button" onClick={onClose} className="icon-btn border border-body/15 bg-white/60" aria-label="Close menu">
                <IconClose size={18} />
              </button>
            </div>
          </div>

          <nav className="mt-12 flex-1" aria-label="Mobile">
            <ul className="space-y-1">
              {primary.map((link, i) => (
                <li key={link.href} className={item} style={stagger(i)}>
                  <Link href={link.href} onClick={onClose} className="flex items-baseline gap-4 py-2">
                    <span className="micro w-6 text-silver-500">{pad2(i + 1)}</span>
                    <span className="font-display text-[2.6rem] leading-none text-chrome-dark">{link.label}</span>
                  </Link>
                  {link.dept && (
                    <div className="flex flex-wrap gap-2 pt-2 pb-3 pl-10">
                      {categories
                        .filter((c) => c.department === link.dept)
                        .map((c) => (
                          <Link
                            key={c.slug}
                            href={`/shop/${c.slug}`}
                            onClick={onClose}
                            className="rounded-full border border-body/12 bg-white/50 px-3 py-1.5 text-xs text-body/80"
                          >
                            {c.name}
                          </Link>
                        ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <ul className={cn('mt-10 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-body/10 pt-8', item)} style={stagger(primary.length)}>
              {secondary.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} onClick={onClose} className="text-sm text-silver-700">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={cn('mt-10 space-y-4', item)} style={stagger(primary.length + 1)}>
            {whatsappNumber && (
              <a
                href={whatsappLink(whatsappNumber, 'Hello Marzeis — I would love some help.')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-chrome w-full"
              >
                <IconWhatsApp size={18} className="text-[#1ea463]" />
                <span>Chat with our concierge</span>
              </a>
            )}
            <div className="flex items-center justify-between text-silver-600">
              <span className="eyebrow">Beddings · Perfume · Chai</span>
              <div className="flex gap-1">
                {instagram && (
                  <a href={instagram} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label="Instagram">
                    <IconInstagram size={18} />
                  </a>
                )}
                {tiktok && (
                  <a href={tiktok} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label="TikTok">
                    <IconTikTok size={18} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
