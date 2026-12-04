import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Playfair } from 'next/font/google'
import { BrandDefs } from '@/components/brand/logo'
import { brand, siteUrl } from '@/lib/site'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })
const playfair = Playfair({ subsets: ['latin'], variable: '--font-playfair', display: 'swap', axes: ['opsz'] })
const playfairItalic = Playfair({
  subsets: ['latin'],
  variable: '--font-playfair-italic',
  display: 'swap',
  style: 'italic',
  axes: ['opsz'],
  preload: false,
})

const title = 'Marzeis — Luxury Bedding, Fine Fragrance & Chai'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: '%s · Marzeis' },
  description: brand.description,
  applicationName: 'Marzeis',
  keywords: [
    'Marzeis',
    'luxury bedding Nigeria',
    'mulberry silk pillowcase',
    'Egyptian cotton sateen duvet set',
    'linen sheets Abuja',
    'extrait de parfum',
    'niche perfume Nigeria',
    'pillow mist',
    'reed diffuser',
    'chai Abuja',
    'spiced chai blend',
    'luxury gifts Abuja',
  ],
  authors: [{ name: 'Marzeis' }],
  creator: 'Marzeis',
  publisher: 'Marzeis',
  category: 'shopping',
  openGraph: {
    type: 'website',
    siteName: 'Marzeis',
    locale: brand.locale,
    url: siteUrl,
    title,
    description: brand.shortDescription,
  },
  twitter: { card: 'summary_large_image', title, description: brand.shortDescription },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  formatDetection: { telephone: false, address: false, email: false },
  appleWebApp: { title: 'Marzeis', statusBarStyle: 'black-translucent', capable: true },
}

export const viewport: Viewport = {
  themeColor: brand.themeColor,
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

/** Runs before paint: enables JS-only motion and skips the intro after the first view of a session. */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('mz-intro')){d.classList.add('intro-seen')}else{sessionStorage.setItem('mz-intro','1')}}catch(e){}})();`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-NG"
      className={`${geist.variable} ${geistMono.variable} ${playfair.variable} ${playfairItalic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <BrandDefs />
        {children}
      </body>
    </html>
  )
}
