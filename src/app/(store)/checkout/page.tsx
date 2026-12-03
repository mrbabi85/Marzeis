import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckoutForm } from '@/components/store/checkout-form'
import { IconArrowLeft } from '@/components/ui/icons'
import { getSettings } from '@/lib/content'
import { NIGERIAN_STATES } from '@/lib/nigeria'
import { paystackEnabled } from '@/lib/paystack'

export const metadata: Metadata = {
  title: 'Secure Checkout',
  robots: { index: false, follow: false },
}

export default async function CheckoutPage() {
  const settings = await getSettings()

  return (
    <section className="min-h-[80svh] bg-pearl pt-32 pb-24 md:pt-36">
      <div className="shell">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <Link href="/cart" className="micro inline-flex items-center gap-2 text-muted transition-colors hover:text-body">
              <IconArrowLeft size={14} /> Back to bag
            </Link>
            <h1 className="font-display mt-5 text-[clamp(2.6rem,6vw,4.8rem)] leading-[0.95] tracking-[-0.025em]">
              Secure <em className="text-amethyst-deep pr-2">checkout</em>
            </h1>
          </div>
          <p className="max-w-sm text-sm text-muted">
            Questions before you pay? Our concierge replies on WhatsApp during {settings.businessHours.toLowerCase()}.
          </p>
        </div>
        <CheckoutForm
          delivery={settings.delivery}
          freeShippingThreshold={settings.freeShippingThreshold}
          paystackEnabled={paystackEnabled()}
          whatsappEnabled={Boolean(settings.whatsappNumber)}
          states={NIGERIAN_STATES}
        />
      </div>
    </section>
  )
}
