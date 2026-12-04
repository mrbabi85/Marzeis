import type { MetadataRoute } from 'next'
import { brand } from '@/lib/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Marzeis — Luxury Bedding, Fine Fragrance & Chai',
    short_name: 'Marzeis',
    description: brand.shortDescription,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f4f5f8',
    theme_color: brand.themeColor,
    categories: ['shopping', 'lifestyle'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Shop bedding', url: '/shop/bedding' },
      { name: 'Shop perfume', url: '/shop/perfume' },
      { name: 'Shop chai', url: '/shop/chai' },
      { name: 'Your bag', url: '/cart' },
    ],
  }
}
