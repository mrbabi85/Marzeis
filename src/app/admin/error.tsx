'use client'

import { useEffect, useState } from 'react'

type Health = {
  database?: { ok: boolean; error?: string; schema?: string }
  media?: { ok: boolean; error?: string }
  env?: Record<string, boolean>
}

/** Console pages: explain what broke instead of the generic "This page couldn't load". */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [health, setHealth] = useState<Health | null>(null)

  useEffect(() => {
    console.error(error)
    fetch('/api/health', { cache: 'no-store' })
      .then((r) => r.json() as Promise<Health>)
      .then(setHealth)
      .catch(() => setHealth({}))
  }, [error])

  const causes: string[] = []
  if (health?.env && !health.env.DATABASE_URL) causes.push('DATABASE_URL is not set in Hostinger’s environment variables.')
  else if (health?.database && !health.database.ok) causes.push(`The database can’t be reached: ${health.database.error}.`)
  else if (health?.database?.schema && health.database.schema !== 'current') causes.push(`Database: ${health.database.schema}.`)
  if (health?.env && !health.env.AUTH_SECRET) causes.push('AUTH_SECRET is not set in Hostinger’s environment variables.')
  if (health?.media && !health.media.ok) causes.push(`Uploads folder isn’t writable (${health.media.error}).`)

  return (
    <div className="flex min-h-svh items-center justify-center px-6 py-16">
      <div className="a-card w-full max-w-lg p-8">
        <p className="eyebrow text-plum-700">Console error</p>
        <h1 className="font-display mt-4 text-4xl leading-none">This page didn’t load</h1>
        {health === null ? (
          <p className="mt-4 text-sm text-silver-700">Checking what went wrong…</p>
        ) : causes.length ? (
          <div className="mt-5 rounded-2xl bg-amber-50 px-4 py-4 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <p className="font-medium">Likely cause:</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              {causes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-amber-800">Fix it by running npm run server:config from the project folder, or in Hostinger → Websites → marzeis.com → Node.js Web App → Environment variables (then redeploy).</p>
          </div>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-silver-700">
            The server hit an unexpected error. Try again; if it keeps happening, send the reference below to your developer — it matches an entry in Hostinger’s runtime logs.
          </p>
        )}
        {error.digest && <p className="mt-5 font-mono text-xs text-silver-600">Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="btn btn-gloss btn-sm">
            <span>Try again</span>
          </button>
          <a href="/api/health" className="btn btn-chrome btn-sm">
            <span>System status</span>
          </a>
        </div>
      </div>
    </div>
  )
}
