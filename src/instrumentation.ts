/** Runs once when the server starts, before it handles requests. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { loadRuntimeEnv } = await import('./lib/runtime-env')
  const loaded = loadRuntimeEnv()
  if (loaded.length) console.log(`[marzeis] loaded ${loaded.length} setting(s) from the server settings file: ${loaded.join(', ')}`)
}
