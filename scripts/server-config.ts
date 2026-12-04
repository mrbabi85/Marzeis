/**
 * Sends the live server's settings from the private .env.hostinger file to https://marzeis.com,
 * so nobody has to paste them into hPanel. Values are never printed.
 *
 *   npm run server:config                          # send every setting found in .env.hostinger
 *   npm run server:config -- PAYSTACK_SECRET_KEY   # send only the named setting(s)
 *   npm run server:config -- --site https://example.com
 *
 * .env.hostinger must also hold SETUP_TOKEN (the key that /api/setup checks).
 * To remove a setting from the server, set it to an empty value in .env.hostinger and name it.
 */
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const KEYS = [
  'DATABASE_URL',
  'AUTH_SECRET',
  'NEXT_PUBLIC_SITE_URL',
  'PAYSTACK_SECRET_KEY',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'MAIL_FROM',
]

const args = process.argv.slice(2)
const siteFlag = args.indexOf('--site')
const site = (siteFlag >= 0 ? args.splice(siteFlag, 2)[1] : 'https://marzeis.com').replace(/\/$/, '')
const only = args.filter((a) => !a.startsWith('--'))

let file: Record<string, string>
try {
  file = parseEnv(readFileSync(new URL('../.env.hostinger', import.meta.url), 'utf8'))
} catch {
  console.error('Could not read .env.hostinger in the project folder.')
  process.exit(1)
}

const token = file.SETUP_TOKEN
if (!token) {
  console.error('SETUP_TOKEN is missing from .env.hostinger.')
  process.exit(1)
}

for (const key of only) {
  if (!KEYS.includes(key)) {
    console.error(`${key} is not a setting this command manages. Known settings: ${KEYS.join(', ')}`)
    process.exit(1)
  }
}

const set: Record<string, string> = {}
for (const key of only.length ? only : KEYS) {
  const value = file[key]
  if (value === undefined) {
    if (only.length) {
      console.error(`${key} is not in .env.hostinger.`)
      process.exit(1)
    }
    continue
  }
  if (/REPLACE/i.test(value)) {
    console.error(`${key} in .env.hostinger still holds a placeholder. Fill it in first.`)
    process.exit(1)
  }
  if (!value && !only.length) continue
  set[key] = value
}
if (!Object.keys(set).length) {
  console.error('Nothing to send: .env.hostinger has none of these settings.')
  process.exit(1)
}

console.log(`Sending ${Object.keys(set).join(', ')} to ${site} …`)
const res = await fetch(`${site}/api/setup`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ set }),
})
const reply = (await res.json().catch(() => null)) as
  | { ok: true; applied: string[]; overriddenByHosting: string[]; saved: string[] }
  | { ok: false; error: string }
  | null

if (res.status === 404) {
  console.error('The site does not have /api/setup yet: wait for the latest deploy to finish, then try again.')
  process.exit(1)
}
if (!reply || !reply.ok) {
  console.error(`The server refused (${res.status}): ${reply && !reply.ok ? reply.error : await res.text().catch(() => 'no details')}`)
  process.exit(1)
}

console.log(`Saved on the server: ${reply.saved.join(', ') || 'nothing'}`)
console.log(`Now in use:          ${reply.applied.join(', ') || 'nothing new'}`)
if (reply.overriddenByHosting.length)
  console.log(`Ignored, because hPanel sets them: ${reply.overriddenByHosting.join(', ')} (remove them in hPanel to use these values)`)

const health = await fetch(`${site}/api/health`, { cache: 'no-store' })
  .then((r) => r.json())
  .catch(() => null)
if (health) {
  const db = health.database ?? {}
  console.log(
    `\nHealth: ${health.ok ? 'OK' : 'not OK'} · database ${db.ok ? `connected (${db.publishedProducts} published products, schema ${db.schema})` : `down: ${db.error}`} · sign-in key ${health.env?.AUTH_SECRET ? 'set' : 'missing'} · email ${health.email} · payments ${health.paystack}`,
  )
}
