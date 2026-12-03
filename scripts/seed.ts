/**
 * Seeds the Marzeis database with the admin account, categories, a demo catalogue and journal posts.
 *
 *   SEED_ADMIN_PASSWORD='…' node --env-file=.env.local scripts/seed.ts [--reset]
 *
 * --reset wipes products, categories and posts first (orders, users and content are untouched).
 */
import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { eq, sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import * as schema from '../src/db/schema.ts'

const { users, categories, products, productMedia, productVariants, posts } = schema

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')
const db = drizzle(neon(url), { schema })
const reset = process.argv.includes('--reset')

const dims: Record<string, { w: number; h: number }> = JSON.parse(
  readFileSync(new URL('./seed-images.json', import.meta.url), 'utf8'),
)

const naira = (n: number) => n * 100

type SeedMedia = { file: string; alt: string }
type SeedVariant = { name: string; price?: number; stock: number }
type SeedProduct = {
  name: string
  slug: string
  department: 'bedding' | 'perfume'
  category: string
  tagline: string
  description: string
  price: number
  compareAtPrice?: number
  stock?: number
  badge?: string
  featured?: boolean
  isNew?: boolean
  details: schema.ProductDetails
  media: SeedMedia[]
  variants?: SeedVariant[]
  sku: string
}

const seedCategories = [
  { name: 'Duvet Sets', slug: 'duvet-sets', department: 'bedding' as const, description: 'Complete duvet sets in sateen, percale and pintuck — the foundation of a beautiful bed.', imageUrl: '/seed/nimbus-sateen-duvet-set-1.jpg' },
  { name: 'Sheets & Pillowcases', slug: 'sheets-pillowcases', department: 'bedding' as const, description: 'Mulberry silk pillowcases, sateen and stonewashed linen sheet sets.', imageUrl: '/seed/lune-silk-pillowcase-1.jpg' },
  { name: 'Pillows & Duvets', slug: 'pillows-duvets', department: 'bedding' as const, description: 'Hotel-grade pillows and all-season duvets engineered for warm nights.', imageUrl: '/seed/cloud-hotel-pillow-1.jpg' },
  { name: 'Accessories', slug: 'bedding-accessories', department: 'bedding' as const, description: 'Silk sleep masks and textured cushions — the finishing touches.', imageUrl: '/seed/boucle-accent-cushion-1.jpg' },
  { name: 'Extraits de Parfum', slug: 'extraits-de-parfum', department: 'perfume' as const, description: 'Our most concentrated compositions — intimate, luminous and long-lasting.', imageUrl: '/seed/amethyst-nocturne-1.jpg' },
  { name: 'Eaux de Parfum', slug: 'eaux-de-parfum', department: 'perfume' as const, description: 'Radiant everyday signatures with presence and polish.', imageUrl: '/seed/silver-iris-1.jpg' },
  { name: 'Home & Linen Fragrance', slug: 'home-fragrance', department: 'perfume' as const, description: 'Pillow mists and reed diffusers to scent the rooms and rituals you love.', imageUrl: '/seed/atelier-reed-diffuser-1.jpg' },
]

const perfumeCare = ['Store upright, away from direct sunlight and heat', 'Apply to pulse points — wrists, neck, behind the ears', 'Allow to dry naturally; do not rub']
const silkCare = ['Hand-wash cold or machine-wash delicate in a mesh bag', 'Use a pH-neutral detergent; no bleach or softener', 'Dry flat in the shade; iron on reverse at low heat']
const cottonCare = ['Machine-wash at 30–40°C with like colours', 'Tumble dry low or line-dry in the shade', 'Iron warm while slightly damp for a crisp finish']

const seedProducts: SeedProduct[] = [
  {
    name: 'Amethyst Nocturne',
    slug: 'amethyst-nocturne',
    department: 'perfume',
    category: 'extraits-de-parfum',
    sku: 'MZ-EX-AMN',
    tagline: 'Violet, black plum & smoked amber',
    badge: 'Signature',
    featured: true,
    price: naira(95000),
    description: `Our signature extrait — composed for the hour when the city lights soften and the evening becomes your own.

Amethyst Nocturne opens with a jewel-bright burst of blackcurrant and violet leaf, crackling with pink pepper. At its heart, buttery orris and a dark Turkish rose unfold over ripe black plum. Hours later, a veil of smoked amber, oud accord and Madagascan vanilla stays close to the skin — and lingers softly on the pillow come morning.`,
    details: {
      notes: { top: ['Blackcurrant', 'Violet leaf', 'Pink pepper'], heart: ['Orris butter', 'Turkish rose', 'Black plum'], base: ['Smoked amber', 'Oud accord', 'Madagascan vanilla'] },
      concentration: 'Extrait de Parfum · 22%',
      family: 'Floral Amber',
      longevity: '10–12 hours',
      sillage: 'Moderate — close and enveloping',
      highlights: ['The Marzeis signature', 'Extrait concentration for all-night wear', 'Beautiful misted lightly over linen'],
      care: perfumeCare,
    },
    media: [
      { file: 'amethyst-nocturne-1', alt: 'Amethyst Nocturne extrait de parfum in violet faceted glass on a purple backdrop' },
      { file: 'amethyst-nocturne-2', alt: 'Folds of amethyst silk evoking the Amethyst Nocturne fragrance' },
      { file: 'amethyst-nocturne-3', alt: 'Deep plum silk pleats in low light' },
    ],
    variants: [
      { name: '50 ml', price: naira(95000), stock: 14 },
      { name: '100 ml', price: naira(145000), stock: 8 },
    ],
  },
  {
    name: 'Silver Iris',
    slug: 'silver-iris',
    department: 'perfume',
    category: 'eaux-de-parfum',
    sku: 'MZ-EDP-SIR',
    tagline: 'Orris, cool bergamot & white musk',
    featured: true,
    isNew: true,
    badge: 'New',
    price: naira(78000),
    description: `Cool, luminous and quietly powdery — the scent of fresh silver, polished linen and first light.

Silver Iris begins with Calabrian bergamot and a shimmer of aldehydes. Its heart is precious orris root softened with violet, while a base of white musk, ambrette seed and pale cedar gives it an effortless, skin-like finish. An office-to-evening signature with remarkable polish.`,
    details: {
      notes: { top: ['Calabrian bergamot', 'Aldehydes', 'Pink pepper'], heart: ['Orris root', 'Violet', 'Heliotrope'], base: ['White musk', 'Ambrette seed', 'Cedar'] },
      concentration: 'Eau de Parfum · 18%',
      family: 'Powdery Floral Musk',
      longevity: '6–8 hours',
      sillage: 'Soft to moderate',
      highlights: ['Clean, polished and versatile', 'Pairs beautifully with Pearl Musk', 'Unisex'],
      care: perfumeCare,
    },
    media: [
      { file: 'silver-iris-1', alt: 'Silver Iris eau de parfum in a clear glass flacon with a silver cap' },
      { file: 'silver-iris-2', alt: 'Liquid silver silk with soft highlights' },
    ],
    variants: [
      { name: '50 ml', price: naira(78000), stock: 20 },
      { name: '100 ml', price: naira(118000), stock: 12 },
    ],
  },
  {
    name: 'Harmattan Amber',
    slug: 'harmattan-amber',
    department: 'perfume',
    category: 'extraits-de-parfum',
    sku: 'MZ-EX-HAM',
    tagline: 'Saffron, dry cedar & golden resin',
    featured: true,
    badge: 'Limited',
    price: naira(98000),
    description: `A love letter to the dry season — golden haze at dusk, warm wind through the palms, the glow of resin on skin.

Harmattan Amber opens with saffron, green cardamom and bright mandarin. Dry cedar and labdanum form its smouldering heart, touched by tobacco flower. Golden amber, benzoin and creamy sandalwood settle into a warm, radiant trail that lasts well into the night.`,
    details: {
      notes: { top: ['Saffron', 'Green cardamom', 'Mandarin'], heart: ['Dry cedar', 'Labdanum', 'Tobacco flower'], base: ['Golden amber', 'Benzoin', 'Sandalwood'] },
      concentration: 'Extrait de Parfum · 24%',
      family: 'Woody Amber',
      longevity: '10–12 hours',
      sillage: 'Strong — leaves a trail',
      highlights: ['Limited seasonal batch', 'Warm, resinous and radiant', 'Unisex'],
      care: perfumeCare,
    },
    media: [
      { file: 'harmattan-amber-1', alt: 'Harmattan Amber extrait in amber glass reflected on a mirrored tray' },
      { file: 'harmattan-amber-2', alt: 'Champagne satin folds in golden light' },
    ],
    variants: [
      { name: '50 ml', price: naira(98000), stock: 9 },
      { name: '100 ml', price: naira(148000), stock: 4 },
    ],
  },
  {
    name: 'Tulip Noir',
    slug: 'tulip-noir',
    department: 'perfume',
    category: 'extraits-de-parfum',
    sku: 'MZ-EX-TNR',
    tagline: 'Black tulip, supple leather & patchouli',
    featured: true,
    isNew: true,
    badge: 'New',
    price: naira(105000),
    description: `Inspired by the tulip in our emblem — rendered in shadow.

A spark of black pepper and bergamot gives way to a velvet-dark tulip accord wrapped in supple leather and iris. Patchouli, vetiver and labdanum build a chypre base of real depth: modern, magnetic and unmistakably Marzeis.`,
    details: {
      notes: { top: ['Black pepper', 'Bergamot', 'Plum skin'], heart: ['Black tulip accord', 'Suede leather', 'Iris'], base: ['Patchouli', 'Vetiver', 'Labdanum'] },
      concentration: 'Extrait de Parfum · 22%',
      family: 'Leather Chypre',
      longevity: '10+ hours',
      sillage: 'Moderate to strong',
      highlights: ['Inspired by the Marzeis tulip', 'A modern leather chypre', 'Evening signature'],
      care: perfumeCare,
    },
    media: [
      { file: 'tulip-noir-1', alt: 'Tulip Noir extrait in a black flacon on a graphite plinth' },
      { file: 'tulip-noir-2', alt: 'Abstract folds of deep violet fabric in soft light' },
    ],
    variants: [
      { name: '50 ml', price: naira(105000), stock: 10 },
      { name: '100 ml', price: naira(158000), stock: 6 },
    ],
  },
  {
    name: 'Pearl Musk',
    slug: 'pearl-musk',
    department: 'perfume',
    category: 'eaux-de-parfum',
    sku: 'MZ-EDP-PMK',
    tagline: 'Clean musk, white pear & cashmere',
    isNew: true,
    price: naira(75000),
    description: `Like skin after a long bath, wrapped in fresh cotton — intimate, luminous and endlessly wearable.

Juicy white pear and bergamot lift a heart of soft white musks, iris and peony. Cashmeran and blonde woods give a velvety, second-skin finish that feels as good layered as it does alone.`,
    details: {
      notes: { top: ['White pear', 'Bergamot', 'Aldehydes'], heart: ['White musk', 'Iris', 'Peony'], base: ['Cashmeran', 'Blonde woods', 'Soft vanilla'] },
      concentration: 'Eau de Parfum · 16%',
      family: 'Musky Floral',
      longevity: '6–8 hours',
      sillage: 'Soft — a skin scent',
      highlights: ['The perfect layering base', 'Clean and comforting', 'Everyday signature'],
      care: perfumeCare,
    },
    media: [
      { file: 'pearl-musk-1', alt: 'Pearl Musk eau de parfum in frosted glass with a brushed silver cap' },
      { file: 'pearl-musk-2', alt: 'Close-up of white silk with pearlescent sheen' },
    ],
    variants: [
      { name: '50 ml', price: naira(75000), stock: 18 },
      { name: '100 ml', price: naira(112000), stock: 10 },
    ],
  },
  {
    name: 'Linen Hour',
    slug: 'linen-hour',
    department: 'perfume',
    category: 'eaux-de-parfum',
    sku: 'MZ-EDP-LNH',
    tagline: 'Sun-dried cotton, neroli & soft suede',
    price: naira(72000),
    description: `The freshest sheets on the brightest morning — bottled.

Neroli, lemon zest and cotton flower open like a window thrown wide. A heart of orange blossom and lily of the valley feels airy and clean, before white musk, cedar and a whisper of suede settle close to the skin.`,
    details: {
      notes: { top: ['Neroli', 'Lemon zest', 'Cotton flower'], heart: ['Orange blossom', 'Lily of the valley', 'Linen accord'], base: ['White musk', 'Cedar', 'Soft suede'] },
      concentration: 'Eau de Parfum · 15%',
      family: 'Fresh Clean',
      longevity: '5–7 hours',
      sillage: 'Moderate',
      highlights: ['Bright, clean and uplifting', 'Made for warm days', 'Unisex'],
      care: perfumeCare,
    },
    media: [
      { file: 'linen-hour-1', alt: 'Linen Hour eau de parfum in square clear glass on white marble' },
      { file: 'linen-hour-2', alt: 'Crisp white bed linen in morning light' },
    ],
    variants: [
      { name: '50 ml', price: naira(72000), stock: 16 },
      { name: '100 ml', price: naira(108000), stock: 9 },
    ],
  },
  {
    name: 'White Petal',
    slug: 'white-petal',
    department: 'perfume',
    category: 'eaux-de-parfum',
    sku: 'MZ-EDP-WPT',
    tagline: 'Gardenia, tuberose & creamy sandalwood',
    price: naira(82000),
    description: `A lush bouquet of white flowers at twilight — sensual, radiant and softly creamy.

Green petals and pear blossom open onto a heart of gardenia, tuberose and jasmine sambac. Creamy sandalwood, musk and a drop of coconut milk give the florals a smooth, glowing finish.`,
    details: {
      notes: { top: ['Bergamot', 'Green petals', 'Pear blossom'], heart: ['Gardenia', 'Tuberose', 'Jasmine sambac'], base: ['Sandalwood', 'Musk', 'Coconut milk'] },
      concentration: 'Eau de Parfum · 18%',
      family: 'White Floral',
      longevity: '7–9 hours',
      sillage: 'Moderate',
      highlights: ['A modern white floral', 'Luminous and feminine', 'Beautiful for occasions'],
      care: perfumeCare,
    },
    media: [
      { file: 'white-petal-1', alt: 'White Petal eau de parfum in a cut-glass bottle among pale blossoms' },
      { file: 'white-petal-2', alt: 'Sheer lavender organza drifting in light' },
    ],
    variants: [
      { name: '50 ml', price: naira(82000), stock: 12 },
      { name: '100 ml', price: naira(125000), stock: 7 },
    ],
  },
  {
    name: 'Stone & Salt',
    slug: 'stone-and-salt',
    department: 'perfume',
    category: 'eaux-de-parfum',
    sku: 'MZ-EDP-SNS',
    tagline: 'Sea salt, wild sage & driftwood',
    price: naira(72000),
    description: `Sun-warmed rock, sea spray and wild herbs on a coastal breeze.

Sea salt, pink grapefruit and wild sage open with a crisp, mineral brightness. Rosemary and geranium add an aromatic lift before driftwood, ambergris and vetiver leave a clean, sun-bleached trail.`,
    details: {
      notes: { top: ['Sea salt', 'Pink grapefruit', 'Wild sage'], heart: ['Mineral accord', 'Rosemary', 'Geranium'], base: ['Driftwood', 'Ambergris', 'Vetiver'] },
      concentration: 'Eau de Parfum · 15%',
      family: 'Aromatic Mineral',
      longevity: '6–8 hours',
      sillage: 'Moderate',
      highlights: ['Fresh, mineral and effortless', 'Perfect for heat and humidity', 'Unisex'],
      care: perfumeCare,
    },
    media: [
      { file: 'stone-and-salt-1', alt: 'Stone & Salt eau de parfum resting on a pale volcanic stone' },
      { file: 'stone-and-salt-2', alt: 'Stone & Salt bottle among weathered rocks and driftwood' },
    ],
    variants: [
      { name: '50 ml', price: naira(72000), stock: 15 },
      { name: '100 ml', price: naira(110000), stock: 8 },
    ],
  },
  {
    name: 'Lavender Pillow Mist',
    slug: 'lavender-pillow-mist',
    department: 'perfume',
    category: 'home-fragrance',
    sku: 'MZ-HF-LPM',
    tagline: 'French lavender, chamomile & sandalwood',
    price: naira(32000),
    stock: 40,
    description: `A bedtime ritual in a bottle. Two or three mists over your pillow and the day begins to fall away.

French lavender and bergamot soften into Roman chamomile and neroli, resting on a gentle base of sandalwood and soft musk. Formulated to be safe on silk, cotton and linen.`,
    details: {
      notes: { top: ['French lavender', 'Bergamot'], heart: ['Roman chamomile', 'Neroli'], base: ['Sandalwood', 'Soft musk'] },
      concentration: 'Linen & pillow mist · 100 ml',
      family: 'Aromatic Floral',
      highlights: ['Mist 2–3 times over pillows 10 minutes before sleep', 'Safe on silk, cotton and linen', 'Pairs with every Marzeis bed'],
      care: ['Shake gently before use', 'Mist from 30 cm; avoid wood and leather surfaces', 'Store away from heat'],
    },
    media: [
      { file: 'lavender-pillow-mist-1', alt: 'A field of French lavender in bloom — the heart of the pillow mist' },
      { file: 'lavender-pillow-mist-2', alt: 'Soft folds of white bed linen' },
    ],
  },
  {
    name: 'Atelier Reed Diffuser',
    slug: 'atelier-reed-diffuser',
    department: 'perfume',
    category: 'home-fragrance',
    sku: 'MZ-HF-ARD',
    tagline: 'Signature scents for the home · 200 ml',
    price: naira(48000),
    description: `Scent a room the way you would scent yourself. Our reed diffuser carries three of our signatures into the home, releasing fragrance gently for up to twelve weeks.

Each hand-finished glass vessel arrives with natural rattan reeds. Flip them weekly for a fresh bloom of scent.`,
    details: {
      concentration: 'Home fragrance · 200 ml',
      family: 'Home',
      highlights: ['Lasts 10–12 weeks', 'Natural rattan reeds included', 'Available in three signatures'],
      care: ['Flip reeds weekly for stronger scent', 'Keep away from polished surfaces', 'Place away from direct sunlight'],
    },
    media: [
      { file: 'atelier-reed-diffuser-1', alt: 'Atelier reed diffuser casting soft leaf shadows on a neutral wall' },
      { file: 'atelier-reed-diffuser-2', alt: 'Atelier reed diffuser on a wooden plate' },
      { file: 'atelier-reed-diffuser-3', alt: 'Reed diffuser on a wooden tray in warm light' },
    ],
    variants: [
      { name: 'Fig & Cedar', stock: 12 },
      { name: 'Amethyst Nocturne', stock: 10 },
      { name: 'Linen Hour', stock: 10 },
    ],
  },
  {
    name: 'Lune Silk Pillowcase',
    slug: 'lune-silk-pillowcase',
    department: 'bedding',
    category: 'sheets-pillowcases',
    sku: 'MZ-BD-LSP',
    tagline: '22 momme mulberry silk · hidden envelope closure',
    badge: 'Signature',
    featured: true,
    price: naira(48000),
    description: `The most beautiful thing you can do for your skin and hair happens while you sleep.

Cut from 22 momme, 6A-grade mulberry silk charmeuse, Lune glides beneath you — reducing friction that causes sleep creases and frizz, and staying naturally cool through warm Abuja nights. A hidden envelope closure keeps every line clean.`,
    details: {
      material: '100% mulberry silk, 6A grade',
      weave: 'Charmeuse · 22 momme',
      dimensions: 'Standard 50 × 75 cm · King 50 × 90 cm',
      colours: ['Pearl', 'Silver'],
      highlights: ['Reduces sleep creases and hair frizz', 'Naturally temperature-regulating', 'Hidden envelope closure'],
      care: silkCare,
    },
    media: [
      { file: 'lune-silk-pillowcase-1', alt: 'Lune silk pillowcases in silver-grey stacked on a bed' },
      { file: 'lune-silk-pillowcase-2', alt: 'A single pearl silk pillowcase on white bedding' },
      { file: 'lune-silk-pillowcase-3', alt: 'White silk fabric against a black background' },
    ],
    variants: [
      { name: 'Standard — Pearl', price: naira(48000), stock: 24 },
      { name: 'Standard — Silver', price: naira(48000), stock: 20 },
      { name: 'King — Pearl', price: naira(56000), stock: 12 },
      { name: 'King — Silver', price: naira(56000), stock: 10 },
    ],
  },
  {
    name: 'Nimbus Sateen Duvet Set',
    slug: 'nimbus-sateen-duvet-set',
    department: 'bedding',
    category: 'duvet-sets',
    sku: 'MZ-BD-NSD',
    tagline: '800 thread count Egyptian cotton sateen',
    featured: true,
    price: naira(185000),
    description: `Liquid sheen, a cool weighted drape and the unmistakable feeling of a grand hotel suite.

Woven from long-staple Egyptian cotton in an 800-thread-count sateen, Nimbus is silky to the touch and gets softer with every wash. Each set includes a duvet cover with hidden button closure, a deep-pocket fitted sheet and two Oxford pillowcases.`,
    details: {
      material: '100% long-staple Egyptian cotton',
      threadCount: '800',
      weave: 'Sateen (one-under, three-over)',
      dimensions: 'Duvet cover, fitted sheet (40 cm pocket) and 2 Oxford pillowcases',
      colours: ['Blush', 'Ivory'],
      highlights: ['Silky, lustrous hand-feel', 'Deep-pocket fitted sheet', 'Hidden button closure'],
      care: cottonCare,
    },
    media: [
      { file: 'nimbus-sateen-duvet-set-1', alt: 'Nimbus sateen duvet set in blush with dramatic window shadow' },
      { file: 'nimbus-sateen-duvet-set-2', alt: 'White sateen pillows striped with morning light' },
    ],
    variants: [
      { name: 'Queen', price: naira(185000), stock: 8 },
      { name: 'King', price: naira(215000), stock: 10 },
      { name: 'Super King', price: naira(245000), stock: 5 },
    ],
  },
  {
    name: 'Moonlit Silver Sheet Set',
    slug: 'moonlit-silver-sheet-set',
    department: 'bedding',
    category: 'sheets-pillowcases',
    sku: 'MZ-BD-MSS',
    tagline: '600 thread count sateen in liquid silver-grey',
    featured: true,
    isNew: true,
    badge: 'New',
    price: naira(145000),
    description: `The colour of moonlight on water — a cool, reflective silver-grey with a soft metallic glow.

Moonlit is woven in a 600-thread-count cotton sateen with a luminous finish that catches the light as you move. The set includes a flat sheet, deep-pocket fitted sheet and two pillowcases.`,
    details: {
      material: '100% cotton sateen',
      threadCount: '600',
      weave: 'Sateen',
      dimensions: 'Flat sheet, fitted sheet (40 cm pocket) and 2 pillowcases',
      colours: ['Moonlit Silver'],
      highlights: ['Luminous silver-grey finish', 'Cool and smooth to the touch', 'Deep-pocket fitted sheet'],
      care: cottonCare,
    },
    media: [
      { file: 'moonlit-silver-sheet-set-1', alt: 'Moonlit silver-grey sateen sheets in soft folds' },
      { file: 'moonlit-silver-sheet-set-2', alt: 'Close-up of silver-grey sateen texture' },
    ],
    variants: [
      { name: 'Queen', price: naira(145000), stock: 10 },
      { name: 'King', price: naira(165000), stock: 8 },
    ],
  },
  {
    name: 'Stonewashed Linen Sheet Set',
    slug: 'stonewashed-linen-sheet-set',
    department: 'bedding',
    category: 'sheets-pillowcases',
    sku: 'MZ-BD-SLS',
    tagline: 'European flax · pre-softened · breathable',
    featured: true,
    price: naira(158000),
    description: `Relaxed, breathable and beautifully rumpled — linen that feels lived-in from the very first night.

Spun from European flax and stonewashed for exceptional softness, our linen wicks moisture and regulates temperature, making it ideal for warm climates. The set includes a flat sheet, fitted sheet and two pillowcases.`,
    details: {
      material: '100% European flax linen',
      weave: 'Plain weave · 170 gsm',
      dimensions: 'Flat sheet, fitted sheet (40 cm pocket) and 2 pillowcases',
      colours: ['Mist Grey', 'Natural'],
      highlights: ['Moisture-wicking and breathable', 'Softer with every wash', 'Effortless, relaxed texture'],
      care: ['Machine-wash at 40°C', 'Tumble dry low and remove while slightly damp', 'Embrace the natural creases — no ironing required'],
    },
    media: [
      { file: 'stonewashed-linen-sheet-set-1', alt: 'Stonewashed linen sheets in mist grey on an unmade bed' },
      { file: 'stonewashed-linen-sheet-set-2', alt: 'Close-up of soft, rumpled linen texture' },
    ],
    variants: [
      { name: 'Queen', price: naira(158000), stock: 7 },
      { name: 'King', price: naira(178000), stock: 6 },
    ],
  },
  {
    name: 'Aurelia Pintuck Duvet Set',
    slug: 'aurelia-pintuck-duvet-set',
    department: 'bedding',
    category: 'duvet-sets',
    sku: 'MZ-BD-APD',
    tagline: 'Hand-pleated pintuck · 400 thread count percale',
    isNew: true,
    price: naira(165000),
    description: `Sculptural texture meets crisp, cool percale.

Aurelia's duvet cover is pleated by hand into a delicate pintuck relief that catches light and shadow across the bed. Woven in a 400-thread-count percale, it feels crisp, matte and wonderfully breathable. Includes duvet cover and two pintuck pillowcases.`,
    details: {
      material: '100% cotton percale',
      threadCount: '400',
      weave: 'Percale with hand-pleated pintuck',
      dimensions: 'Duvet cover and 2 pillowcases',
      colours: ['Ivory'],
      highlights: ['Hand-pleated relief texture', 'Crisp, cool and matte', 'Hidden button closure'],
      care: cottonCare,
    },
    media: [
      { file: 'aurelia-pintuck-duvet-set-1', alt: 'Aurelia pintuck duvet in ivory in a light, modern bedroom' },
      { file: 'aurelia-pintuck-duvet-set-2', alt: 'Bedroom with arched headboard dressed in neutral bedding' },
    ],
    variants: [
      { name: 'Queen', price: naira(165000), stock: 6 },
      { name: 'King', price: naira(190000), stock: 6 },
    ],
  },
  {
    name: 'Midnight Duvet Set',
    slug: 'midnight-duvet-set',
    department: 'bedding',
    category: 'duvet-sets',
    sku: 'MZ-BD-MDS',
    tagline: 'Deep graphite sateen · 600 thread count',
    badge: 'Limited',
    price: naira(175000),
    description: `For bedrooms that feel like a private members' club after dark.

Midnight is a deep, inky graphite woven in 600-thread-count sateen with a subtle sheen. It layers beautifully with Moonlit Silver sheets and a Lune silk pillowcase for a dramatic, tonal bed.`,
    details: {
      material: '100% cotton sateen',
      threadCount: '600',
      weave: 'Sateen',
      dimensions: 'Duvet cover and 2 Oxford pillowcases',
      colours: ['Graphite'],
      highlights: ['Rich, fade-resistant graphite', 'Subtle sheen', 'Layers with Moonlit Silver'],
      care: cottonCare,
    },
    media: [
      { file: 'midnight-duvet-set-1', alt: 'Modern bed with rounded headboard in a dark, moody bedroom' },
      { file: 'midnight-duvet-set-2', alt: 'Graphite bedding in low evening light' },
    ],
    variants: [
      { name: 'Queen', price: naira(175000), stock: 5 },
      { name: 'King', price: naira(198000), stock: 4 },
    ],
  },
  {
    name: 'Cloud Hotel Pillow',
    slug: 'cloud-hotel-pillow',
    department: 'bedding',
    category: 'pillows-duvets',
    sku: 'MZ-BD-CHP',
    tagline: 'Down-alternative fill · medium-firm support',
    price: naira(38000),
    description: `The pillow you never wanted to leave behind at the hotel.

Cloud is filled with a lofty down-alternative microfibre cluster that springs back night after night, encased in a 300-thread-count cotton cover. Medium-firm support suits back and side sleepers alike.`,
    details: {
      material: 'Cotton cover · microfibre cluster fill',
      threadCount: '300',
      dimensions: 'Standard 50 × 75 cm · King 50 × 90 cm',
      highlights: ['Hypoallergenic fill', 'Medium-firm support', 'Machine washable'],
      care: ['Machine-wash warm on gentle', 'Tumble dry low with dryer balls to restore loft', 'Fluff daily'],
    },
    media: [
      { file: 'cloud-hotel-pillow-1', alt: 'Plump white hotel pillows on a freshly made bed' },
      { file: 'cloud-hotel-pillow-2', alt: 'A white pillow resting on crisp bedding' },
    ],
    variants: [
      { name: 'Standard', price: naira(38000), stock: 30 },
      { name: 'King', price: naira(45000), stock: 20 },
    ],
  },
  {
    name: 'All-Season Duvet',
    slug: 'all-season-duvet',
    department: 'bedding',
    category: 'pillows-duvets',
    sku: 'MZ-BD-ASD',
    tagline: 'Breathable fill · 10.5 tog · box-stitched',
    price: naira(120000),
    description: `Light enough for warm nights, cosy enough when the air-conditioning hums.

Our all-season duvet is box-stitched to keep its breathable fill evenly distributed, encased in a soft 300-thread-count cotton shell with corner loops to keep it secure inside your duvet cover.`,
    details: {
      material: 'Cotton shell · breathable microfibre fill',
      dimensions: 'Queen 230 × 220 cm · King 260 × 220 cm',
      highlights: ['Box-stitched construction', 'Corner loops', 'Hypoallergenic'],
      care: ['Machine-wash warm on gentle in a large-capacity machine', 'Tumble dry low', 'Air regularly in the shade'],
    },
    media: [
      { file: 'all-season-duvet-1', alt: 'A white all-season duvet spread across a bed' },
      { file: 'all-season-duvet-2', alt: 'Close-up of soft white duvet folds' },
    ],
    variants: [
      { name: 'Queen', price: naira(120000), stock: 10 },
      { name: 'King', price: naira(140000), stock: 8 },
    ],
  },
  {
    name: 'Bouclé Accent Cushion',
    slug: 'boucle-accent-cushion',
    department: 'bedding',
    category: 'bedding-accessories',
    sku: 'MZ-BD-BAC',
    tagline: 'Textured bouclé · feather insert · 45 × 45 cm',
    price: naira(42000),
    stock: 18,
    description: `A tactile finishing touch for the bed or the armchair.

Covered in a nubby, cream bouclé that catches the light, with a plump feather-blend insert and concealed zip.`,
    details: {
      material: 'Bouclé cover · feather-blend insert',
      dimensions: '45 × 45 cm',
      colours: ['Cream'],
      highlights: ['Removable cover', 'Concealed zip', 'Plump feather-blend insert'],
      care: ['Spot clean cover', 'Dry clean only', 'Plump daily'],
    },
    media: [
      { file: 'boucle-accent-cushion-1', alt: 'A cream bouclé accent cushion on a white surface' },
      { file: 'boucle-accent-cushion-2', alt: 'A white cushion styled on soft bedding' },
    ],
  },
  {
    name: 'Lune Silk Sleep Mask',
    slug: 'lune-silk-sleep-mask',
    department: 'bedding',
    category: 'bedding-accessories',
    sku: 'MZ-BD-LSM',
    tagline: '22 momme mulberry silk · padded · adjustable',
    price: naira(24000),
    description: `Total darkness, the gentlest touch.

Made from the same 22 momme mulberry silk as our pillowcases, with a softly padded interior and an adjustable silk-covered strap that never tugs your hair.`,
    details: {
      material: '100% mulberry silk, 6A grade',
      weave: 'Charmeuse · 22 momme',
      colours: ['Pearl', 'Silver', 'Amethyst'],
      highlights: ['Blocks out light completely', 'Gentle on lashes and skin', 'Adjustable strap'],
      care: silkCare,
    },
    media: [
      { file: 'silk-sleep-mask-1', alt: 'Close-up of lustrous white silk fabric' },
      { file: 'silk-sleep-mask-2', alt: 'Soft white bedding in natural light' },
    ],
    variants: [
      { name: 'Pearl', stock: 20 },
      { name: 'Silver', stock: 16 },
      { name: 'Amethyst', stock: 14 },
    ],
  },
]

const seedPosts = [
  {
    title: 'The Quiet Science of Mulberry Silk',
    slug: 'mulberry-silk-guide',
    coverUrl: '/seed/journal-silk-care.jpg',
    excerpt: 'Momme, grades and why silk is the most restorative thing you can sleep on — plus how to care for it so it lasts for years.',
    body: `Silk has been prized for five thousand years, but its most practical luxury is the least glamorous one: what it does for you while you sleep.

## What "mulberry silk" actually means

Mulberry silk comes from the *Bombyx mori* silkworm, raised on a diet of mulberry leaves. The result is the longest, most uniform fibre in the silk world — which is why it feels smoother, looks more lustrous and lasts far longer than wild silks.

## Momme, decoded

Momme (pronounced *mom-ee*) measures silk's weight and density. The higher the number, the more silk in every square metre:

- **16–19 momme** — light, often used for scarves
- **22 momme** — the sweet spot for bedding: dense, durable and beautifully fluid
- **25+ momme** — heavier and more expensive, with diminishing returns

Our Lune pillowcases and sleep masks are cut from **22 momme, 6A-grade** silk — the highest grade of raw fibre.

## Why your skin and hair will notice

Cotton is absorbent and textured; it tugs at hair and draws moisture from skin. Silk's smooth surface reduces friction, which means fewer sleep creases, less frizz and less breakage. It also regulates temperature naturally — cool on hot nights, gently warm when the air-conditioning is on.

## How to care for silk

1. **Wash cool.** Hand-wash in cold water or use a delicate machine cycle inside a mesh bag.
2. **Choose a pH-neutral detergent.** Skip bleach and fabric softener.
3. **Never tumble dry.** Lay flat or hang in the shade — sunlight fades silk.
4. **Iron on the reverse** at the lowest setting, if needed.

Treated with a little care, a good silk pillowcase will reward you for years.`,
  },
  {
    title: 'The Art of Layering Fragrance',
    slug: 'art-of-layering-fragrance',
    coverUrl: '/seed/journal-layering.jpg',
    excerpt: 'How to build a scent that is entirely your own — from skin preparation to pillow mists and the pairings we love.',
    body: `A fragrance does not have to be worn alone. Layering — combining two or more scents — is how perfumers and collectors create signatures no one else will ever wear.

## Start with the skin

Fragrance clings to moisture. Apply an unscented body oil or lotion first, then spray onto pulse points: wrists, the base of the throat, behind the ears and the inner elbows. Let it dry naturally — rubbing crushes the top notes.

## The rule of weight

Apply the **heavier** scent first and the **lighter** one on top. Rich ambers, woods and leathers act as a foundation; fresh citrus, musks and florals float above them.

## Pairings we love

- **Pearl Musk + Amethyst Nocturne** — a soft musky veil beneath violet and smoked amber. Intimate and addictive.
- **Silver Iris + Linen Hour** — polished orris brightened with neroli and clean cotton. Effortless daytime elegance.
- **Harmattan Amber + Stone & Salt** — golden resin warmed by mineral salt and driftwood. Warm and unexpected.

## Take it to bed

The final layer is the one you sleep in. Two or three mists of **Lavender Pillow Mist** across your pillow ten minutes before bed, or a single spray of your evening extrait held at arm's length over the linen, turns the bedroom into part of the ritual.

## Experiment slowly

Wear a new combination for a full day before deciding. Skin chemistry, heat and humidity all change how a fragrance develops — especially in Abuja, where warmth makes scent bloom beautifully.`,
  },
  {
    title: 'Thread Count, Decoded',
    slug: 'thread-count-decoded',
    coverUrl: '/seed/journal-thread-count.jpg',
    excerpt: 'Sateen or percale? 400 or 800? A clear-eyed guide to choosing sheets that feel incredible — especially in a warm climate.',
    body: `Thread count is the most quoted — and most misunderstood — number in bedding. Here is what it really tells you, and what matters more.

## What thread count measures

Thread count is the number of horizontal and vertical threads woven into one square inch of fabric. More threads generally means a smoother, denser cloth — up to a point. Beyond roughly 800, manufacturers often twist thin threads together to inflate the number without improving the feel.

## Fibre matters more than the number

A 400-thread-count sheet in long-staple Egyptian cotton will outperform a 1,000-thread-count sheet made from short, brittle fibres. Long-staple cotton is stronger, softer and pills far less.

## Sateen vs percale vs linen

- **Sateen** (our *Nimbus*, *Moonlit* and *Midnight* sets) uses a one-under, three-over weave. It feels silky, looks lustrous and drapes with weight. Wonderful in air-conditioned rooms.
- **Percale** (our *Aurelia* set) is a one-over, one-under weave: crisp, matte and cool — like a freshly pressed shirt.
- **Linen** is woven from flax. It breathes superbly, wicks moisture and softens with every wash — ideal for warm, humid nights.

## Choosing for a warm climate

If you sleep hot, start with **linen or percale**. If you love a silky, hotel-like feel and sleep with air-conditioning, choose **sateen**. And whichever you pick, finish the bed with a **silk pillowcase** — cool on the face, kind to hair.

## The finishing touch

Deep-pocket fitted sheets (ours fit mattresses up to 40 cm) stay put through the night. Wash new bedding before first use to relax the fibres, and rotate between two sets to extend their life.`,
  },
]

async function main() {
  if (reset) {
    console.log('↺ Resetting catalogue…')
    await db.execute(sql`TRUNCATE TABLE product_media, product_variants, products, categories, posts RESTART IDENTITY CASCADE`)
  }

  // Admin account
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@marzeis.com').toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD
  const [existingAdmin] = await db.select({ id: users.id }).from(users).where(eq(users.email, email))
  if (!existingAdmin) {
    if (!password) throw new Error('Set SEED_ADMIN_PASSWORD to create the admin account')
    await db.insert(users).values({ name: 'Marzeis Admin', email, passwordHash: await bcrypt.hash(password, 11), role: 'admin' })
    console.log(`✓ Admin account created: ${email}`)
  } else {
    console.log(`• Admin account exists: ${email}`)
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(products)
  if (count > 0) {
    console.log(`• ${count} products already present — skipping catalogue (use --reset to reseed).`)
    return
  }

  const catRows = await db
    .insert(categories)
    .values(seedCategories.map((c, i) => ({ ...c, sortOrder: i })))
    .returning({ id: categories.id, slug: categories.slug })
  const catId = new Map(catRows.map((c) => [c.slug, c.id]))
  console.log(`✓ ${catRows.length} categories`)

  for (const [index, p] of seedProducts.entries()) {
    const variantStock = p.variants?.reduce((sum, v) => sum + v.stock, 0)
    const [row] = await db
      .insert(products)
      .values({
        name: p.name,
        slug: p.slug,
        department: p.department,
        categoryId: catId.get(p.category) ?? null,
        tagline: p.tagline,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        stock: variantStock ?? p.stock ?? 0,
        sku: p.sku,
        status: 'published',
        featured: p.featured ?? false,
        isNew: p.isNew ?? false,
        badge: p.badge ?? null,
        details: p.details,
        sortOrder: index,
      })
      .returning({ id: products.id })

    await db.insert(productMedia).values(
      p.media.map((m, i) => ({
        productId: row.id,
        url: `/seed/${m.file}.jpg`,
        type: 'image' as const,
        alt: m.alt,
        width: dims[m.file]?.w ?? null,
        height: dims[m.file]?.h ?? null,
        sortOrder: i,
      })),
    )

    if (p.variants?.length) {
      await db.insert(productVariants).values(
        p.variants.map((v, i) => ({
          productId: row.id,
          name: v.name,
          price: v.price ?? null,
          stock: v.stock,
          sku: `${p.sku}-${String(i + 1).padStart(2, '0')}`,
          sortOrder: i,
        })),
      )
    }
    console.log(`✓ ${p.name}`)
  }

  const now = Date.now()
  await db.insert(posts).values(
    seedPosts.map((post, i) => ({
      ...post,
      status: 'published' as const,
      publishedAt: new Date(now - (i + 1) * 1000 * 60 * 60 * 24 * 9),
    })),
  )
  console.log(`✓ ${seedPosts.length} journal posts`)
}

main()
  .then(() => {
    console.log('Done.')
    process.exit(0)
  })
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
