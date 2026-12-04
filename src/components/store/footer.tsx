import Link from 'next/link'
import { Mark, Wordmark } from '@/components/brand/logo'
import { NewsletterForm } from '@/components/store/newsletter-form'
import type { NavCategory } from '@/components/store/header'
import { IconClock, IconFacebook, IconInstagram, IconMail, IconPin, IconPinterest, IconTikTok, IconWhatsApp, IconX } from '@/components/ui/icons'
import { RevealLines } from '@/components/ui/rich'
import type { Settings } from '@/lib/content-defaults'
import { DEPARTMENT_LABELS, DEPARTMENTS } from '@/lib/departments'
import { whatsappLink } from '@/lib/utils'

export function Footer({
  settings,
  categories,
  newsletter,
}: {
  settings: Settings
  categories: NavCategory[]
  newsletter: { title: string; text: string }
}) {
  const year = new Date().getFullYear()
  const socials = [
    { href: settings.social.instagram, label: 'Instagram', Icon: IconInstagram },
    { href: settings.social.tiktok, label: 'TikTok', Icon: IconTikTok },
    { href: settings.social.facebook, label: 'Facebook', Icon: IconFacebook },
    { href: settings.social.x, label: 'X', Icon: IconX },
    { href: settings.social.pinterest, label: 'Pinterest', Icon: IconPinterest },
  ].filter((s) => s.href)

  const columns = [
    ...DEPARTMENTS.map((department) => {
      const label = DEPARTMENT_LABELS[department]
      const inDepartment = categories.filter((c) => c.department === department)
      return {
        title: label,
        links: [
          { label: inDepartment.length ? `All ${label.toLowerCase()}` : 'Coming soon', href: `/shop/${department}` },
          ...inDepartment.map((c) => ({ label: c.name, href: `/shop/${c.slug}` })),
        ],
      }
    }),
    {
      title: 'Maison',
      links: [
        { label: 'Our story', href: '/about' },
        { label: 'Journal', href: '/journal' },
        { label: 'Track an order', href: '/track-order' },
        { label: 'Shipping & returns', href: '/shipping-returns' },
        { label: 'FAQ', href: '/faq' },
        { label: 'Contact', href: '/contact' },
      ],
    },
  ]

  return (
    <footer className="surface-silver relative isolate overflow-hidden text-body">
      <div className="rule-plum absolute inset-x-0 top-0" />
      <div className="shell relative pt-24 md:pt-32">
        <div className="grid gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-24">
          <div>
            <p data-reveal className="eyebrow flex items-center gap-3 text-plum-700">
              <Mark tone="ink" className="h-5 w-auto" /> The Atelier Letter
            </p>
            <h2 className="font-display mt-6 text-[clamp(2.6rem,6vw,5rem)] leading-[0.95] tracking-[-0.02em]">
              <RevealLines text={newsletter.title} lineClassName="text-chrome-dark" />
            </h2>
            <p data-reveal className="mt-6 max-w-md leading-relaxed text-muted">
              {newsletter.text}
            </p>
            <NewsletterForm className="mt-9 max-w-lg" />
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="eyebrow text-silver-500">{col.title}</p>
                <ul className="mt-6 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="link-underline text-[0.92rem] text-body/80 transition-colors hover:text-plum-700">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-20 grid gap-6 border-t border-body/10 pt-10 text-sm text-silver-700 sm:grid-cols-2 lg:grid-cols-4">
          {settings.whatsappNumber ? (
            <a
              href={whatsappLink(settings.whatsappNumber, settings.whatsappGreeting)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 transition-colors hover:text-body"
            >
              <IconWhatsApp size={18} className="text-[#1ea463]" /> WhatsApp concierge
            </a>
          ) : (
            <Link href="/contact" className="flex items-center gap-3 transition-colors hover:text-body">
              <IconWhatsApp size={18} className="text-[#1ea463]" /> Concierge
            </Link>
          )}
          {settings.contactEmail && (
            <a href={`mailto:${settings.contactEmail}`} className="flex items-center gap-3 transition-colors hover:text-body">
              <IconMail size={18} className="text-plum-700" /> {settings.contactEmail}
            </a>
          )}
          <p className="flex items-center gap-3">
            <IconClock size={18} className="text-plum-700" /> {settings.businessHours}
          </p>
          <p className="flex items-center gap-3">
            <IconPin size={18} className="text-plum-700" /> {settings.address}
          </p>
        </div>
      </div>

      <div className="relative mt-16 px-3 md:mt-20" aria-hidden>
        <div data-reveal="fade" className="mx-auto max-w-[1500px]">
          <Wordmark tone="ink" className="h-auto w-full opacity-90" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#f1f2f5] to-transparent" />
      </div>

      <div className="shell relative flex flex-col gap-5 border-t border-body/10 py-7 text-xs text-silver-600 md:flex-row md:items-center md:justify-between">
        <p>
          © {year} {settings.storeName}. Beddings · Perfume · Chai.
        </p>
        <div className="flex flex-wrap items-center gap-2" aria-label="Accepted payments">
          {['Paystack', 'Visa', 'Mastercard', 'Verve', 'Transfer', 'USSD'].map((p) => (
            <span key={p} className="rounded-md border border-body/12 bg-white/50 px-2 py-1 text-[0.62rem] tracking-[0.12em] text-silver-700 uppercase">
              {p}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-body">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-body">
            Terms
          </Link>
          {socials.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="transition-colors hover:text-plum-700">
              <Icon size={17} />
            </a>
          ))}
        </div>
      </div>
    </footer>
  )
}
