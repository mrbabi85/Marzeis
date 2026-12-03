import 'server-only'
import nodemailer, { type Transporter } from 'nodemailer'

/**
 * Outgoing email through an ordinary mailbox (Hostinger: smtp.hostinger.com, port 465).
 * Set SMTP_HOST, SMTP_USER and SMTP_PASS (optionally SMTP_PORT and MAIL_FROM). Until they are set,
 * emails are skipped silently so checkout and the console keep working.
 */
export function mailConfig() {
  const host = process.env.SMTP_HOST?.trim()
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS
  if (!host || !user || !pass) return null
  const port = Number(process.env.SMTP_PORT) || 465
  return { host, port, user, pass, secure: port === 465, from: process.env.MAIL_FROM?.trim() || `Marzeis <${user}>` }
}

export const mailEnabled = () => mailConfig() !== null

let transporter: Transporter | null = null
let transporterKey = ''

function transport() {
  const config = mailConfig()!
  const key = `${config.host}:${config.port}:${config.user}`
  if (!transporter || transporterKey !== key) {
    transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 15_000,
      socketTimeout: 20_000,
    })
    transporterKey = key
  }
  return transporter
}

export type MailMessage = { to: string; subject: string; html: string; text: string; replyTo?: string }

export async function sendMail(message: MailMessage): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const config = mailConfig()
  if (!config) return { ok: false, skipped: true }
  if (!message.to) return { ok: false, error: 'No recipient' }
  try {
    await transport().sendMail({ from: config.from, ...message })
    return { ok: true }
  } catch (error) {
    console.error('[mail] send failed:', message.subject, (error as Error).message)
    return { ok: false, error: (error as Error).message }
  }
}
