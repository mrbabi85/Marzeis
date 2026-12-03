import type { Metadata } from 'next'
import { EmailTest } from '@/components/admin/email-test'
import { SettingsForm } from '@/components/admin/settings-form'
import { Badge, Card, PageHeader } from '@/components/admin/ui'
import { requireUser } from '@/lib/auth'
import { getSettings } from '@/lib/content'
import { mailConfig } from '@/lib/mail'
import { storageStatus } from '@/lib/media-store'
import { paystackMode } from '@/lib/paystack'
import { absoluteUrl } from '@/lib/site'
import { formatDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Settings' }

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

const Env = ({ children }: { children: string }) => <code className="text-plum-800">{children}</code>

export default async function SettingsPage() {
  const user = await requireUser(['admin'])
  const [settings, storage] = await Promise.all([getSettings(), storageStatus({ usage: true })])
  const mode = paystackMode()
  const mail = mailConfig()

  return (
    <>
      <PageHeader eyebrow="Atelier" title="Settings" description="Store details, concierge, delivery and payments." />
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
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
                  In Hostinger → Websites → marzeis.com → Node.js / Web App → Environment variables, add <Env>PAYSTACK_SECRET_KEY</Env>.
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

        <Card title="Email" actions={<Badge tone={mail ? 'published' : 'cancelled'}>{mail ? 'Connected' : 'Not set up'}</Badge>}>
          {mail ? (
            <p className="text-sm leading-relaxed text-silver-800">
              Sending from <strong className="text-body">{mail.from}</strong>. Customers get receipts and shipping updates; new orders and website messages go to{' '}
              <strong className="text-body">{settings.contactEmail}</strong> (change it below under Store details).
            </p>
          ) : (
            <div className="space-y-3 text-sm leading-relaxed text-silver-800">
              <p>Order receipts, shipping updates and new-order alerts are off until a mailbox is connected. Everything else works.</p>
              <ol className="list-decimal space-y-1 pl-5 text-silver-700">
                <li>Create a mailbox in Hostinger → Emails, e.g. orders@marzeis.com.</li>
                <li>
                  Add <Env>SMTP_HOST</Env> = smtp.hostinger.com, <Env>SMTP_PORT</Env> = 465, <Env>SMTP_USER</Env> = the mailbox, <Env>SMTP_PASS</Env> = its password to the
                  Web App’s environment variables.
                </li>
                <li>Redeploy, then send a test below.</li>
              </ol>
            </div>
          )}
          <div className="mt-4">
            <span className="a-label">Send a test email</span>
            <EmailTest defaultTo={settings.contactEmail || user.email} disabled={!mail} />
          </div>
        </Card>

        <Card title="Media storage" actions={<Badge tone={storage.ok ? 'published' : 'cancelled'}>{storage.ok ? 'Ready' : 'Not writable'}</Badge>}>
          {storage.ok ? (
            <div className="space-y-2 text-sm leading-relaxed text-silver-800">
              <p>
                Images and videos are stored on the Hostinger server, outside the website’s build folder, so they survive every redeploy. Pictures are optimised to AVIF/WebP for each
                screen size.
              </p>
              <p className="text-silver-700">
                {storage.files ?? 0} file{storage.files === 1 ? '' : 's'} · {formatBytes(storage.bytes ?? 0)} · in use since {formatDate(new Date(storage.since))}
              </p>
            </div>
          ) : (
            <div className="space-y-2 text-sm leading-relaxed text-silver-800">
              <p>
                Uploads can’t be saved right now ({storage.error}). Set <Env>MEDIA_DIR</Env> in the Web App’s environment variables to a folder the site can write to, outside{' '}
                <code>public_html</code>, then redeploy.
              </p>
            </div>
          )}
        </Card>
      </div>
      <SettingsForm initial={settings} />
    </>
  )
}
