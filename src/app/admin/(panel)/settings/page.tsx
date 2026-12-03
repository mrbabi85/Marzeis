import type { Metadata } from 'next'
import { SettingsForm } from '@/components/admin/settings-form'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'
import { paystackMode } from '@/lib/paystack'
import { absoluteUrl } from '@/lib/site'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  await requireUser(['admin'])
  const settings = await getSettings()
  const mode = paystackMode()
  const blob = Boolean(process.env.BLOB_READ_WRITE_TOKEN)

  return (
    <>
      <PageHeader eyebrow="Atelier" title="Settings" description="Store details, concierge, delivery and payments." />
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card
          title="Paystack payments"
          actions={<Badge tone={mode === 'live' ? 'published' : mode === 'test' ? 'pending' : 'cancelled'}>{mode === 'off' ? 'Not connected' : `${mode} mode`}</Badge>}
        >
          {mode === 'off' ? (
            <div className="space-y-3 text-sm leading-relaxed text-silver-800">
              <p>Card checkout is switched off until a Paystack secret key is added. Customers can still order via WhatsApp.</p>
              <ol className="list-decimal space-y-1 pl-5 text-silver-700">
                <li>
                  Copy your <strong className="text-body">Secret key</strong> from Paystack → Settings → API Keys &amp; Webhooks.
                </li>
                <li>
                  In Vercel → Project → Settings → Environment Variables, add <code className="text-plum-800">PAYSTACK_SECRET_KEY</code>.
                </li>
                <li>Redeploy — the badge above turns green.</li>
              </ol>
            </div>
          ) : (
            <p className="text-sm text-silver-800">
              Checkout is live{mode === 'test' ? ' in test mode — use Paystack test cards; no real money moves' : ''}. Payments are verified on the server before an order is confirmed.
            </p>
          )}
          <div className="mt-4">
            <span className="a-label">Webhook URL (add in Paystack)</span>
            <code className="block rounded-xl bg-body/[0.04] px-3 py-2.5 font-mono text-xs break-all text-silver-800">{absoluteUrl('/api/paystack/webhook')}</code>
          </div>
        </Card>
        <Card title="Media storage" actions={<Badge tone={blob ? 'published' : 'cancelled'}>{blob ? 'Connected' : 'Missing'}</Badge>}>
          <p className="text-sm leading-relaxed text-silver-800">
            Images and videos upload directly to Vercel Blob and are served worldwide from its CDN, then optimised to AVIF/WebP for every screen size.
          </p>
        </Card>
      </div>
      <SettingsForm initial={settings} />
    </>
  )
}
