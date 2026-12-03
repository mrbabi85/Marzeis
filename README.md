# Marzeis — Luxury Bedding & Fine Fragrance

A Next.js 16 storefront and staff console for Marzeis.

## Stack

- **Next.js 16** (App Router, Turbopack) · React 19 · Tailwind CSS 4
- **Neon Postgres** via Drizzle ORM — products, orders, content, team
- **Vercel Blob** — product images and videos (uploaded straight from the browser)
- **Paystack** — card, bank transfer and USSD checkout (popup, with hosted-page fallback)
- WhatsApp concierge, llms.txt, sitemap, robots, JSON-LD, Google product feed, RSS

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon Postgres (added by the Vercel Neon integration) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store `marzeis-media` |
| `AUTH_SECRET` | Signs staff sessions (48+ random characters) |
| `PAYSTACK_SECRET_KEY` | Enables card checkout (`sk_test_…` or `sk_live_…`) |
| `NEXT_PUBLIC_SITE_URL` | Optional — canonical domain once a custom domain is attached |

Pull them locally with `vercel env pull .env.local`.

## Scripts

```bash
npm run dev            # local development
npm run build          # production build
npm run db:push        # apply schema changes to Neon
SEED_ADMIN_PASSWORD='…' npm run db:seed          # create the admin + demo catalogue
SEED_ADMIN_PASSWORD='…' node --env-file=.env.local scripts/seed.ts --reset   # re-seed the catalogue
```

## Paystack

1. Add `PAYSTACK_SECRET_KEY` in Vercel → Settings → Environment Variables and redeploy.
2. In Paystack → Settings → API Keys & Webhooks, set the webhook URL to `https://<domain>/api/paystack/webhook`.

Every payment is verified server-side (redirect + signed webhook) before an order is marked paid and stock is deducted.

## Roles

- **Admin** — everything, including orders, revenue, subscribers, team and settings.
- **Staff** — products, media, categories, homepage, pages, FAQ, journal and messages.

Staff are invited from **Console → Team**.
