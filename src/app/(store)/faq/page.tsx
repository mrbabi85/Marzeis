import type { Metadata } from 'next'
import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ProsePage } from '@/components/store/prose-page'
import { IconPlus, IconWhatsApp } from '@/components/ui/icons'
import { getFaq, getSettings } from '@/lib/content'
import { faqLd } from '@/lib/seo'
import { whatsappLink } from '@/lib/utils'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Delivery, payment, fragrance concentrations, silk care, sizing and returns — answers to common questions about shopping with Marzeis.',
  alternates: { canonical: '/faq' },
}

export default async function FaqPage() {
  const [faq, settings] = await Promise.all([getFaq(), getSettings()])
  return (
    <>
      <JsonLd data={faqLd(faq.items)} />
      <ProsePage eyebrow="Customer care" title={faq.title} intro={faq.intro}>
        <div className="mt-14 max-w-3xl">
          {faq.items.map((item, i) => (
            <details key={item.q} className="acc" open={i === 0}>
              <summary className="!font-display !text-[1.3rem] !normal-case !tracking-normal md:!text-[1.5rem]">
                {item.q}
                <IconPlus size={18} className="acc-icon shrink-0" />
              </summary>
              <p className="acc-body max-w-2xl leading-[1.8] text-muted">{item.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-4 rounded-[2rem] bg-white/70 p-8 ring-1 ring-mist md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-2xl">Still wondering?</p>
            <p className="mt-1 text-sm text-muted">Our concierge replies {settings.businessHours.toLowerCase()}.</p>
          </div>
          {settings.whatsappNumber ? (
            <a href={whatsappLink(settings.whatsappNumber, settings.whatsappGreeting)} target="_blank" rel="noopener noreferrer" className="btn btn-chrome">
              <IconWhatsApp size={17} />
              <span>Ask on WhatsApp</span>
            </a>
          ) : (
            <Link href="/contact" className="btn btn-chrome">
              <span>Contact us</span>
            </Link>
          )}
        </div>
      </ProsePage>
    </>
  )
}
