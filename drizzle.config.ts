import { existsSync } from 'node:fs'
import { defineConfig } from 'drizzle-kit'

// Local runs read the database URL from .env.local; on the server it comes from the environment.
if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local')

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? '',
  },
  strict: false,
  verbose: false,
})
