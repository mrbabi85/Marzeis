import type { Metadata } from 'next'
import { asc, desc } from 'drizzle-orm'
import { MessageActions } from '@/components/admin/message-actions'
import { Badge, Card, Empty, Initials, PageHeader } from '@/components/admin/ui'
import { IconMail, IconWhatsApp } from '@/components/ui/icons'
import { db } from '@/db'
import { messages } from '@/db/schema'
import { requireUser } from '@/lib/auth'
import { formatDateTime, whatsappLink } from '@/lib/utils'

export const metadata: Metadata = { title: 'Messages' }

export default async function MessagesPage() {
  await requireUser()
  const rows = await db.select().from(messages).orderBy(asc(messages.handled), desc(messages.createdAt)).limit(200)
  const open = rows.filter((r) => !r.handled).length

  return (
    <>
      <PageHeader eyebrow="Customers" title="Messages" description={`Enquiries from the contact page. ${open} awaiting a reply.`} />
      {rows.length === 0 ? (
        <Card>
          <Empty title="Inbox zero" text="New enquiries from the contact page will appear here." />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((m) => {
            const phoneDigits = (m.phone ?? '').replace(/\D/g, '').replace(/^0/, '234')
            return (
              <article key={m.id} className={`a-card p-5 md:p-6 ${m.handled ? 'opacity-60' : ''}`}>
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <Initials name={m.name} className="size-10" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{m.name}</p>
                        {!m.handled && <Badge tone="pending">New</Badge>}
                        {m.subject && <span className="text-xs text-silver-600">· {m.subject}</span>}
                      </div>
                      <p className="mt-0.5 text-xs text-silver-600">
                        {m.email}
                        {m.phone ? ` · ${m.phone}` : ''} · {formatDateTime(m.createdAt)}
                      </p>
                    </div>
                  </div>
                  <MessageActions id={m.id} handled={m.handled} />
                </div>
                <p className="mt-4 whitespace-pre-line text-[0.92rem] leading-relaxed text-silver-800 md:pl-14">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2 md:pl-14">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message to Marzeis'}`)}`} className="btn btn-chrome btn-sm">
                    <IconMail size={14} />
                    <span>Reply by email</span>
                  </a>
                  {phoneDigits.length >= 10 && (
                    <a href={whatsappLink(phoneDigits, `Hello ${m.name.split(' ')[0]}, thank you for contacting Marzeis.`)} target="_blank" rel="noopener noreferrer" className="btn btn-chrome btn-sm">
                      <IconWhatsApp size={14} />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
