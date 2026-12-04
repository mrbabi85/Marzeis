/**
 * Server settings kept in a private file on the server, outside the deployed app folder.
 *
 * Hostinger replaces the app folder on every deploy, but files in the hosting account's home folder
 * survive (uploaded media lives in ~/marzeis-media for the same reason). This file holds the same
 * settings as hPanel → Node.js Web App → Environment variables, and lets them be set from the
 * project folder with `npm run server:config`, which sends them to /api/setup.
 *
 * Settings made in hPanel always win over the file.
 *
 * Loaded at start-up by next.config.ts (build and start) and src/instrumentation.ts.
 * No 'server-only' import: next.config.ts loads this file outside React.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseEnv } from 'node:util'

export const RUNTIME_ENV_KEYS = [
  'DATABASE_URL',
  'AUTH_SECRET',
  'NEXT_PUBLIC_SITE_URL',
  'PAYSTACK_SECRET_KEY',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'MAIL_FROM',
] as const
export type RuntimeEnvKey = (typeof RUNTIME_ENV_KEYS)[number]

export const isRuntimeEnvKey = (key: string): key is RuntimeEnvKey => (RUNTIME_ENV_KEYS as readonly string[]).includes(key)

export function runtimeEnvFile() {
  return process.env.MARZEIS_ENV_FILE?.trim() || path.join(os.homedir(), 'marzeis-config', 'server.env')
}

/** Settings currently saved in the file (only the known keys). */
export function readRuntimeEnv(): Partial<Record<RuntimeEnvKey, string>> {
  const file = runtimeEnvFile()
  if (!existsSync(file)) return {}
  try {
    const parsed = parseEnv(readFileSync(file, 'utf8'))
    const out: Partial<Record<RuntimeEnvKey, string>> = {}
    for (const key of RUNTIME_ENV_KEYS) if (parsed[key]) out[key] = parsed[key]
    return out
  } catch (error) {
    console.error('[marzeis] could not read the server settings file', error instanceof Error ? error.message : error)
    return {}
  }
}

/** Copies saved settings into process.env, without overriding anything already set (hPanel wins). */
export function loadRuntimeEnv() {
  const saved = readRuntimeEnv()
  const loaded: RuntimeEnvKey[] = []
  for (const [key, value] of Object.entries(saved) as [RuntimeEnvKey, string][]) {
    if (process.env[key]) continue
    process.env[key] = value
    loaded.push(key)
  }
  return loaded
}

function quote(value: string) {
  if (/[\r\n]/.test(value)) throw new Error('Values cannot contain line breaks')
  if (!value.includes("'")) return `'${value}'`
  if (!value.includes('"') && !value.includes('\\')) return `"${value}"`
  throw new Error('Values cannot contain both quote characters')
}

/**
 * Saves settings to the file (empty string = remove) and applies them to this running server.
 * A key that hPanel already sets (to a different value) is saved but not applied, because hPanel wins.
 */
export function writeRuntimeEnv(changes: Partial<Record<RuntimeEnvKey, string>>) {
  const before = readRuntimeEnv()
  const next: Partial<Record<RuntimeEnvKey, string>> = { ...before }
  for (const [key, value] of Object.entries(changes) as [RuntimeEnvKey, string][]) {
    if (value) next[key] = value
    else delete next[key]
  }

  const file = runtimeEnvFile()
  const lines = [
    '# Marzeis server settings, written by /api/setup (npm run server:config). Private: do not share.',
    '# hPanel environment variables take precedence over this file.',
    ...RUNTIME_ENV_KEYS.filter((k) => next[k]).map((k) => `${k}=${quote(next[k]!)}`),
    '',
  ]
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, lines.join('\n'), { mode: 0o600 })
  renameSync(tmp, file)

  const applied: RuntimeEnvKey[] = []
  const overriddenByHosting: RuntimeEnvKey[] = []
  for (const key of Object.keys(changes) as RuntimeEnvKey[]) {
    const current = process.env[key]
    // A value that differs from what the file held before came from hPanel, which wins.
    if (current && current !== before[key]) {
      if (current !== next[key]) overriddenByHosting.push(key)
      continue
    }
    if (next[key]) process.env[key] = next[key]
    else delete process.env[key]
    applied.push(key)
  }
  return { applied, overriddenByHosting, saved: RUNTIME_ENV_KEYS.filter((k) => next[k]) }
}
