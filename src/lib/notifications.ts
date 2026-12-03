import 'server-only'
import type { Message, Order } from '@/db/schema'
import { getSettings } from './content'
import { sendMail } from './mail'
import { absoluteUrl } from './site'
import { formatDateTime, formatMoney } from './utils'

/*
 * Transactional emails. Every function is fire-and-forget: it never throws, so a mail outage can't
 * break checkout or the console. Call them inside `after()` so the customer isn't kept waiting.
 */

const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const PLUM = '#3622a6'
const INK = '#17121f'
const MUTED = '#6d6879'

function layout({ preheader, heading, intro, body, cta }: { preheader: string; heading: string; intro: string; body?: string; cta?: { label: string; href: string } }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f4f5f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${INK}">
<span style="display:none!important;opacity:0;color:transparent;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f8;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td align="center" style="padding:6px 0 22px"><a href="${esc(absoluteUrl('/'))}"><img src="${esc(absoluteUrl('/brand/marzeis-logo-email.png'))}" width="240" alt="Marzeis — Beddings, Perfume, Chai" style="display:block;width:240px;max-width:70%;height:auto;border:0;font-family:Georgia,serif;font-size:28px;color:#3622a6"></a></td></tr>
<tr><td style="background:#ffffff;border:1px solid #dccdf9;border-radius:22px;padding:34px 30px">
<h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:28px;line-height:1.2;color:${INK}">${esc(heading)}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:${MUTED}">${intro}</p>
${body ?? ''}
${cta ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:26px"><tr><td style="border-radius:999px;background:${PLUM}"><a href="${esc(cta.href)}" style="display:inline-block;padding:13px 26px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#ffffff;text-decoration:none">${esc(cta.label)}</a></td></tr></table>` : ''}
</td></tr>
<tr><td align="center" style="padding:20px 10px 0;font-size:12px;line-height:1.6;color:#878a95">Marzeis · Beddings, Perfume &amp; Chai<br><a href="${esc(absoluteUrl('/'))}" style="color:#878a95">${esc(absoluteUrl('/').replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></td></tr>
</table></td></tr></table></body></html>`
}

function orderTable(order: Order) {
  const money = (n: number) => formatMoney(n, order.currency)
  const rows = order.items
    .map(
      (i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #efeff3;font-size:14px">${esc(i.name)}${i.variantName ? `<br><span style="color:${MUTED};font-size:12px">${esc(i.variantName)}</span>` : ''}</td>
<td style="padding:10px 0;border-bottom:1px solid #efeff3;font-size:14px;color:${MUTED};text-align:center;white-space:nowrap">× ${i.quantity}</td>
<td style="padding:10px 0;border-bottom:1px solid #efeff3;font-size:14px;text-align:right;white-space:nowrap">${money(i.unitPrice * i.quantity)}</td></tr>`,
    )
    .join('')
  const line = (label: string, value: string, strong = false) =>
    `<tr><td colspan="2" style="padding:5px 0;font-size:${strong ? 16 : 14}px;${strong ? 'font-weight:600' : `color:${MUTED}`}">${label}</td><td style="padding:5px 0;text-align:right;font-size:${strong ? 16 : 14}px;${strong ? 'font-weight:600' : ''}">${value}</td></tr>`
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #efeff3">${rows}
${line('Subtotal', money(order.subtotal))}
${order.discount ? line(`Discount${order.discountCode ? ` (${esc(order.discountCode)})` : ''}`, `−${money(order.discount)}`) : ''}
${line(esc(order.deliveryMethod), order.shippingFee ? money(order.shippingFee) : 'Complimentary')}
${line('Total', money(order.total), true)}</table>`
}

function addressBlock(order: Order) {
  const a = order.shippingAddress
  const lines = [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', '), a.country].filter(Boolean).map(esc)
  return `<p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:${MUTED}"><strong style="color:${INK}">Delivery</strong><br>${lines.join('<br>')}${a.notes ? `<br><em>“${esc(a.notes)}”</em>` : ''}</p>`
}

function orderText(order: Order) {
  const money = (n: number) => formatMoney(n, order.currency)
  return [
    ...order.items.map((i) => `- ${i.quantity} × ${i.name}${i.variantName ? ` (${i.variantName})` : ''}: ${money(i.unitPrice * i.quantity)}`),
    `Subtotal: ${money(order.subtotal)}`,
    ...(order.discount ? [`Discount${order.discountCode ? ` (${order.discountCode})` : ''}: -${money(order.discount)}`] : []),
    `${order.deliveryMethod}: ${order.shippingFee ? money(order.shippingFee) : 'Complimentary'}`,
    `Total: ${money(order.total)}`,
  ].join('\n')
}

const trackUrl = (order: Order) => absoluteUrl(`/track-order?reference=${encodeURIComponent(order.reference)}&email=${encodeURIComponent(order.email)}`)
const firstName = (order: Order) => order.customerName.split(' ')[0] || order.customerName

async function storeInbox() {
  const settings = await getSettings()
  return settings.contactEmail
}

async function safely(label: string, work: () => Promise<unknown>) {
  try {
    await work()
  } catch (error) {
    console.error(`[notify] ${label}`, error)
  }
}

/** Paystack payment confirmed (webhook or redirect): receipt to the customer, alert to the store. */
export function notifyOrderPaid(order: Order) {
  return safely('order paid', async () => {
    await sendMail({
      to: order.email,
      subject: `Your Marzeis order ${order.reference} is confirmed`,
      html: layout({
        preheader: `We’re preparing order ${order.reference}.`,
        heading: `Thank you, ${firstName(order)}.`,
        intro: `Your payment was received and order <strong style="color:${INK}">${esc(order.reference)}</strong> is confirmed. We’re preparing it with care and will email you again when it’s on its way.`,
        body: orderTable(order) + addressBlock(order),
        cta: { label: 'Track your order', href: trackUrl(order) },
      }),
      text: `Thank you, ${firstName(order)}. Your Marzeis order ${order.reference} is confirmed.\n\n${orderText(order)}\n\nTrack it: ${trackUrl(order)}`,
    })
    await notifyStoreNewOrder(order, 'Paid online')
  })
}

/** WhatsApp checkout: the order is reserved until the concierge confirms payment. */
export function notifyOrderReserved(order: Order) {
  return safely('order reserved', async () => {
    await sendMail({
      to: order.email,
      subject: `We’ve reserved your Marzeis order ${order.reference}`,
      html: layout({
        preheader: 'Continue on WhatsApp to confirm payment and delivery.',
        heading: `Reserved for you, ${firstName(order)}.`,
        intro: `Order <strong style="color:${INK}">${esc(order.reference)}</strong> is reserved. Our concierge will confirm payment and delivery with you on WhatsApp. You’ll receive another email once payment is confirmed.`,
        body: orderTable(order) + addressBlock(order),
        cta: { label: 'View your order', href: trackUrl(order) },
      }),
      text: `Order ${order.reference} is reserved. Our concierge will confirm payment and delivery with you on WhatsApp.\n\n${orderText(order)}\n\n${trackUrl(order)}`,
    })
    await notifyStoreNewOrder(order, 'WhatsApp, awaiting payment')
  })
}

async function notifyStoreNewOrder(order: Order, how: string) {
  const to = await storeInbox()
  if (!to) return
  const admin = absoluteUrl(`/admin/orders/${order.id}`)
  await sendMail({
    to,
    replyTo: order.email,
    subject: `New order ${order.reference} · ${formatMoney(order.total, order.currency)} (${how})`,
    html: layout({
      preheader: `${order.customerName} · ${formatMoney(order.total, order.currency)}`,
      heading: `New order ${order.reference}`,
      intro: `${esc(order.customerName)} · <a href="mailto:${esc(order.email)}" style="color:${PLUM}">${esc(order.email)}</a> · ${esc(order.phone)}<br>${esc(how)} · ${esc(formatDateTime(order.createdAt))}`,
      body: orderTable(order) + addressBlock(order),
      cta: { label: 'Open in console', href: admin },
    }),
    text: `New order ${order.reference} (${how})\n${order.customerName} · ${order.email} · ${order.phone}\n\n${orderText(order)}\n\n${admin}`,
  })
}

const STATUS_COPY: Partial<Record<Order['status'], { subject: string; heading: string; intro: string }>> = {
  paid: { subject: 'Payment confirmed', heading: 'Payment confirmed', intro: 'We’ve received your payment and are preparing your order with care. We’ll email you again when it’s on its way.' },
  processing: { subject: 'Being prepared', heading: 'Your order is being prepared', intro: 'Your pieces are being wrapped at the studio. We’ll email you as soon as they’re on their way.' },
  shipped: { subject: 'On its way', heading: 'Your order is on its way', intro: 'Your order has left the studio. Our delivery partner will contact you on the phone number you gave us.' },
  delivered: { subject: 'Delivered', heading: 'Delivered, with love', intro: 'Your order has been delivered. We hope it brings you many restful nights. Simply reply to this email if anything isn’t perfect.' },
  cancelled: { subject: 'Cancelled', heading: 'Your order was cancelled', intro: 'This order has been cancelled. If you’ve already paid, our team will be in touch about your refund. Reply to this email with any questions.' },
}

/** Customer update when staff move an order forward in the console. */
export function notifyOrderStatus(order: Order) {
  const copy = STATUS_COPY[order.status]
  if (!copy) return Promise.resolve()
  return safely('order status', async () => {
    const inbox = await storeInbox()
    await sendMail({
      to: order.email,
      replyTo: inbox || undefined,
      subject: `${copy.subject} · Marzeis order ${order.reference}`,
      html: layout({
        preheader: copy.intro,
        heading: copy.heading,
        intro: `Hello ${esc(firstName(order))}, ${copy.intro.charAt(0).toLowerCase()}${copy.intro.slice(1)}`,
        body: orderTable(order),
        cta: { label: 'Track your order', href: trackUrl(order) },
      }),
      text: `Hello ${firstName(order)}, ${copy.intro}\n\nOrder ${order.reference}\n${orderText(order)}\n\n${trackUrl(order)}`,
    })
  })
}

/** Contact form → store inbox, with Reply going straight to the customer. */
export function notifyContactMessage(message: Pick<Message, 'name' | 'email' | 'phone' | 'subject' | 'message'>) {
  return safely('contact message', async () => {
    const to = await storeInbox()
    if (!to) return
    await sendMail({
      to,
      replyTo: message.email,
      subject: `Website message from ${message.name}${message.subject ? `: ${message.subject}` : ''}`,
      html: layout({
        preheader: message.message.slice(0, 120),
        heading: message.subject || 'New website message',
        intro: `${esc(message.name)} · <a href="mailto:${esc(message.email)}" style="color:${PLUM}">${esc(message.email)}</a>${message.phone ? ` · ${esc(message.phone)}` : ''}`,
        body: `<p style="margin:0;white-space:pre-wrap;font-size:15px;line-height:1.7">${esc(message.message)}</p>`,
        cta: { label: 'Open messages', href: absoluteUrl('/admin/messages') },
      }),
      text: `${message.name} <${message.email}>${message.phone ? ` · ${message.phone}` : ''}\n\n${message.message}`,
    })
  })
}

/** Settings → "Send test email". */
export async function sendTestEmail(to: string) {
  return sendMail({
    to,
    subject: 'Marzeis test email',
    html: layout({ preheader: 'Email is working.', heading: 'Email is working', intro: 'Order confirmations, shipping updates and new-order alerts will be sent from this address.' }),
    text: 'Email is working. Order confirmations, shipping updates and new-order alerts will be sent from this address.',
  })
}
