import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: { default: 'Atelier Console', template: '%s · Marzeis Console' },
  robots: { index: false, follow: false, nocache: true },
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-pearl text-body [color-scheme:light]">{children}</div>
}
