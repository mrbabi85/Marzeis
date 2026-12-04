# Marzeis — Luxury Bedding & Fine Fragrance

A Next.js 16 storefront and staff console for Marzeis, hosted on Hostinger (Node.js Web App).

## Stack

- **Next.js 16** (App Router) · React 19 · Tailwind CSS 4
- **Neon Postgres** via Drizzle ORM — products, orders, discount codes, content, team
- **Media on the server** — images and videos upload in resumable chunks to a folder outside the
  build (`~/marzeis-media`), so they survive redeploys, and are served from `/media/…`
- **Paystack** — card, bank transfer and USSD checkout (popup, with hosted-page fallback)
- **Email** over SMTP (Hostinger mailbox) — receipts, shipping updates, new-order and contact alerts
- WhatsApp concierge, llms.txt, sitemap, robots, JSON-LD, Google product feed, RSS

## Deploying

Pushing to `main` on GitHub (`mrbabi85/Marzeis`) redeploys the site automatically through
Hostinger → Websites → marzeis.com → Node.js Web App. Build command `npm run build`, start command
`npm start`, Node 20.9 or newer.

If a change touches `src/db/schema.ts`, run `npm run db:push` **before** pushing — the new code
expects the new columns.

After a deploy, <https://marzeis.com/api/health> shows whether the database, media folder, email and
Paystack are connected (yes/no only, no secrets).

## Environment variables

Locally they live in `.env.local`. For the live site there are two ways to set them:

- **From the project folder (no hPanel needed):** put them in the private, git-ignored `.env.hostinger`
  and run `npm run server:config` (or `npm run server:config -- PAYSTACK_SECRET_KEY` to send one).
  The site checks them (it test-connects `DATABASE_URL`), saves them in `~/marzeis-config/server.env`
  on the server, outside the app folder so deploys don't erase it, and uses them straight away, with
  no redeploy. `.env.hostinger` must also hold `SETUP_TOKEN`; `/api/setup` stores only its SHA-256
  hash. To rotate it, put a new token in `.env.hostinger` and its hash in `src/app/api/setup/route.ts`.
- **Or in Hostinger** → Node.js Web App → Environment variables, then redeploy. Values set there
  take precedence over the saved file.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string (required) |
| `AUTH_SECRET` | Signs staff sessions — 48+ random characters (required) |
| `NEXT_PUBLIC_SITE_URL` | `https://marzeis.com` — canonical links, emails, sitemap |
| `PAYSTACK_SECRET_KEY` | Enables card checkout (`sk_test_…` or `sk_live_…`) |
| `SMTP_HOST`, `SMTP_PORT` | `smtp.hostinger.com`, `465` |
| `SMTP_USER`, `SMTP_PASS` | The sending mailbox, e.g. `orders@marzeis.com`, and its password |
| `MAIL_FROM` | Optional — e.g. `Marzeis <orders@marzeis.com>` |
| `MEDIA_DIR` | Optional — upload folder; defaults to `~/marzeis-media` in production |

Without SMTP the shop works normally; emails are simply skipped.

## Scripts

```bash
npm run dev              # local development
npm run build            # production build
npm run db:push          # apply schema changes to Neon
npm run admin:password   # set a new console password for admin@marzeis.com and print it
npm run server:config    # send .env.hostinger settings to the live server (no hPanel)
npm run admin:password -- someone@marzeis.com    # …or for another team member
SEED_ADMIN_PASSWORD='…' npm run db:seed          # create the admin + demo catalogue
```

## Paystack

1. Add `PAYSTACK_SECRET_KEY` to the Web App's environment variables and redeploy.
2. In Paystack → Settings → API Keys & Webhooks, set the webhook URL to `https://marzeis.com/api/paystack/webhook`.

Every payment is verified server-side (redirect + signed webhook) before an order is marked paid and
stock is deducted.

## Console

Sign in at `/admin`.

- **Admin** — everything: orders, discount codes, revenue, subscribers, team and settings.
- **Staff** — products, media, categories, homepage, pages, FAQ, journal and messages.

Staff are invited from **Console → Team**.
