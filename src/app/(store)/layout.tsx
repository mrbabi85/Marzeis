import { CartDrawer } from '@/components/store/cart-drawer'
import { CartProvider } from '@/components/store/cart-context'
import { Footer } from '@/components/store/footer'
import { Header, type MegaFeature, type NavCategory } from '@/components/store/header'
import { Intro } from '@/components/store/intro'
import { RevealObserver } from '@/components/store/reveal-observer'
import { RouteVeil } from '@/components/store/route-veil'
import { WhatsAppConcierge } from '@/components/store/whatsapp'
import { getAnnouncement, getHomeContent, getSettings } from '@/lib/content'
import { DEPARTMENTS, type Department } from '@/lib/departments'
import { getCatalog, getCategories } from '@/lib/queries'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, announcement, home, categories, catalog] = await Promise.all([
    getSettings(),
    getAnnouncement(),
    getHomeContent(),
    getCategories(),
    getCatalog(),
  ])

  const counts = new Map<string, number>()
  for (const p of catalog) if (p.category) counts.set(p.category.slug, (counts.get(p.category.slug) ?? 0) + 1)

  const navCategories: NavCategory[] = categories
    .map((c) => ({ name: c.name, slug: c.slug, department: c.department, count: counts.get(c.slug) ?? 0 }))
    .filter((c) => c.count > 0)

  const features = (department: Department): MegaFeature[] =>
    catalog
      .filter((p) => p.department === department)
      .sort((a, b) => Number(b.featured) - Number(a.featured))
      .slice(0, 2)
      .map((p) => ({
        name: p.name,
        slug: p.slug,
        image: p.media.find((m) => m.type === 'image')?.url ?? null,
        price: p.fromPrice,
        tagline: p.tagline,
        hasVariants: p.hasVariants,
      }))

  // Only what the bag drawer renders — this ships with every page, so keep it lean.
  const suggestions = catalog
    .filter((p) => p.inStock && p.fromPrice <= 5000000)
    .slice(0, 6)
    .map(({ id, name, slug, price, fromPrice, media, variants }) => ({ id, name, slug, price, fromPrice, media: media.filter((m) => m.type === 'image').slice(0, 1), variants }))

  return (
    <CartProvider currency={settings.currency} freeShippingThreshold={settings.freeShippingThreshold}>
      <Intro />
      <RouteVeil />
      <Header
        categories={navCategories}
        features={Object.fromEntries(DEPARTMENTS.map((d) => [d, features(d)])) as Record<Department, MegaFeature[]>}
        announcement={announcement.enabled ? announcement.messages.filter(Boolean) : []}
        whatsappNumber={settings.whatsappNumber}
        instagram={settings.social.instagram}
        tiktok={settings.social.tiktok}
      />
      <main id="main" className="relative">
        {children}
      </main>
      <Footer settings={settings} categories={navCategories} newsletter={home.newsletter} />
      <CartDrawer suggestions={suggestions} />
      <WhatsAppConcierge number={settings.whatsappNumber} greeting={settings.whatsappGreeting} hours={settings.businessHours} />
      <RevealObserver />
    </CartProvider>
  )
}
