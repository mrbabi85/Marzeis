import type { NextConfig } from 'next'
import { loadRuntimeEnv } from './src/lib/runtime-env'

// Settings saved on the server by /api/setup (hPanel environment variables still win).
loadRuntimeEnv()

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.paystack.com")' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [60, 75, 85],
    deviceSizes: [420, 640, 828, 1080, 1280, 1600, 2048],
    imageSizes: [48, 96, 160, 256, 384],
    // All media is served from this site (/seed/… bundled, /media/… uploaded), so no remote hosts.
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/seed/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/shop/all', destination: '/shop', permanent: true },
      { source: '/products/:slug', destination: '/product/:slug', permanent: true },
      { source: '/admin/dashboard', destination: '/admin', permanent: false },
    ]
  },
}

export default nextConfig
