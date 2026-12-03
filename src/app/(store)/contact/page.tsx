import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactForm } from '@/components/store/contact-form'
import { IconArrowUpRight, IconClock, IconMail, IconPhone, IconPin, IconWhatsApp } from '@/components/ui/icons'
import { renderEmphasis } from '@/components/ui/rich'
import { getPage, getSettings } from '@/lib/content'
import { whatsappLink } from '@/lib/utils'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage('contact')
  return { title: page.title, description: page.seoDescription, alternates: { canonical: '/contact' } }
}

export default async function ContactPage() {
  const [page, settings] = await Promise.all([getPage('contact'), getSettings()])
  const details = [
    settings.contactEmail && { Icon: IconMail, label: 'Email', value: settings.contactEmail, href: `mailto:${settings.contactEmail}` },
    settings.contactPhone && { Icon: IconPhone, label: 'Phone', value: settings.contactPhone, href: `tel:${settings.contactPhone.replace(/\s/g, '')}` },
    { Icon: IconClock, label: 'Hours', value: settings.businessHours },
    { Icon: IconPin, label: 'Studio', value: settings.address },
  ].filter(Boolean) as { Icon: typeof IconMail; label: string; value: string; href?: string }[]

  return (
    <section className="bg-pearl pt-36 pb-24 md:pt-44 md:pb-32">
      <div className="shell">
        <p className="eyebrow text-plum-600">Concierge</p>
        <h1 className="font-display em-amethyst mt-6 max-w-4xl text-[clamp(2.8rem,7vw,5.8rem)] leading-[0.92] tracking-[-0.03em]">
          {renderEmphasis(page.title)}
        </h1>
        <p className="mt-7 max-w-xl text-[1.1rem] leading-relaxed text-muted">{page.intro}</p>

        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="space-y-4">
            {settings.whatsappNumber && (
              <a
                href={whatsappLink(settings.whatsappNumber, settings.whatsappGreeting)}
                target="_blank"
                rel="noopener noreferrer"
                className="panel-silver frame-plum group relative isolate block overflow-hidden rounded-[2rem] p-8 text-body"
              >
                <span className="pointer-events-none absolute -top-16 -right-16 -z-10 size-56 rounded-full bg-[#1ea463]/15 blur-3xl" />
                <IconWhatsApp size={30} className="text-[#1ea463]" />
                <p className="font-display mt-8 text-3xl">Chat on WhatsApp</p>
                <p className="mt-2 text-sm text-muted">The fastest way to reach us — real people, usually within minutes.</p>
                <span className="mt-6 inline-flex items-center gap-2 text-[0.7rem] tracking-[0.2em] text-plum-700 uppercase">
                  Start a conversation <IconArrowUpRight size={14} className="transition-transform duration-500 group-hover:rotate-45" />
                </span>
              </a>
            )}
            <ul className="divide-y divide-mist rounded-[2rem] bg-white/70 px-6 ring-1 ring-mist">
              {details.map(({ Icon, label, value, href }) => (
                <li key={label} className="flex items-center gap-4 py-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pearl-2 text-plum-700">
                    <Icon size={18} />
                  </span>
                  <span>
                    <span className="micro block text-muted">{label}</span>
                    {href ? (
                      <a href={href} className="link-underline">
                        {value}
                      </a>
                    ) : (
                      <span>{value}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <p className="px-2 text-sm text-muted">
              Looking for an order? <Link href="/track-order" className="link-underline text-body">Track it here</Link>.
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
    </section>
  )
}
