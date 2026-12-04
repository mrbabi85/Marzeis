/**
 * Default copy and settings. Everything here is editable from the admin dashboard —
 * values saved there are merged over these defaults.
 */

export type NavLink = { label: string; href: string }

export type DeliveryMethod = {
  id: string
  label: string
  description: string
  /** Minor units (kobo). */
  fee: number
  eta: string
  enabled: boolean
}

export type Settings = {
  storeName: string
  currency: 'NGN' | 'USD' | 'GHS' | 'ZAR' | 'KES'
  /** Digits only, with country code — e.g. 2348012345678 */
  whatsappNumber: string
  whatsappGreeting: string
  contactEmail: string
  contactPhone: string
  address: string
  businessHours: string
  social: { instagram: string; tiktok: string; facebook: string; x: string; pinterest: string }
  delivery: DeliveryMethod[]
  /** Minor units. 0 disables free delivery. Applies to non-pickup methods. */
  freeShippingThreshold: number
  lowStockThreshold: number
}

export type HeroContent = {
  eyebrow: string
  /** Supports *italic* emphasis and line breaks. */
  headline: string
  subheadline: string
  primaryCta: NavLink
  secondaryCta: NavLink
  mediaType: 'shader' | 'image' | 'video'
  mediaUrl: string
  posterUrl: string
  featuredProductSlug: string
}

export type AnnouncementContent = { enabled: boolean; messages: string[] }

export type WorldPanel = { title: string; text: string; image: string; cta: NavLink }

export type HomeContent = {
  featured: { eyebrow: string; title: string; subtitle: string }
  worlds: { bedding: WorldPanel; perfume: WorldPanel; chai: WorldPanel }
  manifesto: { eyebrow: string; statement: string }
  scentLibrary: { eyebrow: string; title: string; text: string }
  materials: { eyebrow: string; title: string; items: { name: string; spec: string; text: string; image: string }[] }
  story: { eyebrow: string; title: string; body: string; image: string; cta: NavLink }
  promises: { title: string; text: string }[]
  newsletter: { title: string; text: string }
  marquee: string[]
}

export type PageContent = { title: string; intro: string; body: string; seoDescription: string }
export type FaqContent = { title: string; intro: string; items: { q: string; a: string }[] }

export const PAGE_KEYS = ['about', 'shipping-returns', 'privacy', 'terms', 'contact'] as const
export type PageKey = (typeof PAGE_KEYS)[number]

export const defaultSettings: Settings = {
  storeName: 'Marzeis',
  currency: 'NGN',
  whatsappNumber: '',
  whatsappGreeting: 'Hello Marzeis — I would love some help choosing.',
  contactEmail: 'hello@marzeis.com',
  contactPhone: '',
  address: 'Los Angeles Mall, Abuja, Nigeria',
  businessHours: 'Monday – Saturday · 9am – 7pm WAT',
  social: { instagram: '', tiktok: '', facebook: '', x: '', pinterest: '' },
  delivery: [
    {
      id: 'abuja',
      label: 'Abuja delivery',
      description: 'Doorstep delivery anywhere in Abuja (FCT)',
      fee: 350000,
      eta: '1–2 business days',
      enabled: true,
    },
    {
      id: 'nationwide',
      label: 'Nationwide delivery',
      description: 'Tracked courier to every state in Nigeria',
      fee: 750000,
      eta: '3–5 business days',
      enabled: true,
    },
    {
      id: 'pickup',
      label: 'Studio pickup',
      description: 'Collect from our studio at Los Angeles Mall, Abuja',
      fee: 0,
      eta: 'Ready within 24 hours',
      enabled: true,
    },
  ],
  freeShippingThreshold: 25000000,
  lowStockThreshold: 5,
}

export const defaultHero: HeroContent = {
  eyebrow: 'Beddings · Perfume · Chai',
  headline: 'Rest, *refined*\nto an art.',
  subheadline:
    'Mulberry silk, 800-thread sateen and extraits de parfum — composed for the quiet hours between dusk and dawn.',
  primaryCta: { label: 'Shop Bedding', href: '/shop/bedding' },
  secondaryCta: { label: 'Discover Perfume', href: '/shop/perfume' },
  mediaType: 'shader',
  mediaUrl: '',
  posterUrl: '',
  featuredProductSlug: 'amethyst-nocturne',
}

export const defaultAnnouncement: AnnouncementContent = {
  enabled: true,
  messages: [
    'Complimentary Abuja delivery on orders above ₦250,000',
    'Secure checkout with Paystack — card, bank transfer & USSD',
    'Personal shopping concierge on WhatsApp',
  ],
}

export const defaultHome: HomeContent = {
  featured: {
    eyebrow: 'The Atelier Edit',
    title: 'Objects of *quiet* luxury',
    subtitle: 'Our most coveted pieces — chosen for the bedroom, composed for the senses.',
  },
  worlds: {
    bedding: {
      title: 'The Bedding Atelier',
      text: 'Mulberry silk that remembers your shape. Sateen with the weight of a grand hotel suite. Linen softened by stone.',
      image: '/seed/editorial-bedding.jpg',
      cta: { label: 'Enter bedding', href: '/shop/bedding' },
    },
    perfume: {
      title: 'The Perfume Library',
      text: 'Extraits and eaux de parfum built in layers — to wear on skin, to mist across linen, to leave lingering in a room.',
      image: '/seed/amethyst-nocturne-1.jpg',
      cta: { label: 'Enter perfume', href: '/shop/perfume' },
    },
    chai: {
      title: 'The Chai Ritual',
      text: 'Spiced and loose-leaf blends, steeped slowly — a warm cup for the hour before rest and the first quiet moment of the morning.',
      image: '',
      cta: { label: 'Enter chai', href: '/shop/chai' },
    },
  },
  manifesto: {
    eyebrow: 'Our philosophy',
    statement:
      'The most intimate luxuries are the ones no one else sees — the weight of silk at midnight, the trace of scent on a pillow at dawn, the first warm cup of chai.',
  },
  scentLibrary: {
    eyebrow: 'Olfactive architecture',
    title: 'Every scent, built in *three movements*',
    text: 'Top notes greet you. The heart reveals character. The base lingers on skin and linen long after you have gone.',
  },
  materials: {
    eyebrow: 'Material intelligence',
    title: 'Engineered for *deeper* sleep',
    items: [
      {
        name: 'Mulberry Silk',
        spec: '22 momme · 6A grade',
        text: 'Temperature-regulating, friction-free and naturally hypoallergenic — kind to skin, kinder to hair.',
        image: '/seed/material-silk.jpg',
      },
      {
        name: 'Egyptian Sateen',
        spec: '800 thread count',
        text: 'Long-staple cotton woven one-under, three-over for a liquid sheen and a cool, weighted drape.',
        image: '/seed/material-sateen.jpg',
      },
      {
        name: 'French Linen',
        spec: 'Stonewashed flax',
        text: 'Breathable through Abuja heat, softer with every wash, with an easy, lived-in texture.',
        image: '/seed/material-linen.jpg',
      },
    ],
  },
  story: {
    eyebrow: 'The Marzeis story',
    title: 'Drawn from a single *tulip*',
    body: 'Our emblem is a tulip drawn in one unbroken line — petals, stem and leaf connected, the way rest and ritual are connected. Marzeis began with a simple conviction: the bedroom deserves the same devotion as the wardrobe. Every sheet and every extrait is chosen for how it feels at 2am, not only how it looks at noon.',
    image: '/seed/editorial-story.jpg',
    cta: { label: 'Read our story', href: '/about' },
  },
  promises: [
    { title: 'Secure checkout', text: 'Paystack-protected payments by card, bank transfer or USSD.' },
    { title: 'Nationwide delivery', text: 'Tracked delivery from Abuja to every state in Nigeria.' },
    { title: 'WhatsApp concierge', text: 'Real people to help you choose a scent, a size or a gift.' },
    { title: 'Considered packaging', text: 'Every order is wrapped with care and arrives ready to gift.' },
  ],
  newsletter: {
    title: 'Join the Atelier',
    text: 'Private previews, restocks and the occasional letter on the art of rest. No noise — ever.',
  },
  marquee: ['Mulberry silk', 'Extrait de parfum', '800 thread count', 'Stonewashed linen', 'Pillow mists', 'Home fragrance', 'Spiced chai'],
}

export const defaultFaq: FaqContent = {
  title: 'Questions, answered',
  intro: 'Everything you might want to know before your first night with Marzeis. Still curious? Our concierge is a message away.',
  items: [
    {
      q: 'How long does delivery take?',
      a: 'Abuja orders arrive within 1–2 business days. Nationwide deliveries take 3–5 business days via tracked courier. You will receive updates by email and WhatsApp once your order ships.',
    },
    {
      q: 'Which payment methods do you accept?',
      a: 'Checkout is powered by Paystack. You can pay securely by debit or credit card, bank transfer, USSD or Apple Pay where available. We never see or store your card details.',
    },
    {
      q: 'What is the difference between Extrait de Parfum and Eau de Parfum?',
      a: 'Concentration. Our extraits contain 20–25% perfume oils for intimate, long-lasting wear (8–12 hours). Eaux de parfum sit at 15–18% and project more freely, lasting 6–8 hours.',
    },
    {
      q: 'How do I care for mulberry silk?',
      a: 'Hand-wash cold or machine-wash on a delicate cycle inside a mesh bag with a pH-neutral detergent. Never tumble dry — lay flat or hang in the shade, and iron on the reverse at a low setting.',
    },
    {
      q: 'Which bedding size should I choose?',
      a: 'Our Queen sets fit mattresses up to 150 × 200 cm, King up to 180 × 200 cm and Super King up to 200 × 200 cm, with deep-pocket fitted sheets for mattresses up to 40 cm high. Message us with your mattress size if in doubt.',
    },
    {
      q: 'Can I return or exchange an item?',
      a: 'Unused bedding in its original packaging can be returned or exchanged within 7 days of delivery. For hygiene reasons, opened fragrances cannot be returned, but we are always happy to help you choose via a discovery consultation first.',
    },
    {
      q: 'Do you offer gift wrapping and notes?',
      a: 'Every order is wrapped with care. Add a personal message in the order notes at checkout and we will hand-write it on a card for you.',
    },
    {
      q: 'How can I reach you?',
      a: 'Tap the WhatsApp button on any page to speak with our concierge, or use the contact page. We reply Monday to Saturday, 9am – 7pm WAT.',
    },
  ],
}

export const defaultPages: Record<PageKey, PageContent> = {
  about: {
    title: 'Our Story',
    intro: 'An atelier devoted to the hours between dusk and dawn.',
    seoDescription:
      'Marzeis is a Nigerian house of luxury bedding, fine fragrance and chai — mulberry silk, sateen, linen, extraits de parfum and slow-steeped chai blends.',
    body: `## A tulip, drawn in one line

Our emblem is a tulip drawn in a single unbroken stroke — petals, stem and leaf all connected. It is how we think about rest: not a single object, but a ritual in which every element touches the next. The sheet you slip into. The mist you draw across the pillow. The scent that stays on your wrist after the lights go out.

## Bedding, engineered for sleep

We work with mulberry silk graded 6A, long-staple Egyptian cotton woven into 800-thread sateen, and French flax stonewashed for softness. Every fabric is chosen for how it behaves in a warm climate — how it breathes, how it drapes, how it feels at 2am.

## Perfume, built in layers

Our fragrances are composed in three movements: a luminous opening, a heart with character, and a base designed to linger on skin and on linen. Extraits for intimacy. Eaux de parfum for presence. Mists and diffusers to scent the rooms you love.

## Chai, steeped slowly

The third house of Marzeis is chai: spiced and loose-leaf blends made for lingering — the warm cup before the lights go down, the first quiet moment of the morning. Blended with the same care as our linens and our perfumes, and wrapped to be shared.

## Made to be kept

We would rather you owned fewer, better things. That is why every Marzeis piece is made to last, wrapped with care, and supported by a real concierge team — a message away on WhatsApp.`,
  },
  'shipping-returns': {
    title: 'Shipping & Returns',
    intro: 'Delivered with care, from our studio to your door.',
    seoDescription: 'Delivery times, fees and returns for Marzeis bedding, fragrance and chai orders across Nigeria.',
    body: `## Delivery

| Method | Timing | Fee |
| --- | --- | --- |
| Abuja delivery | 1–2 business days | ₦3,500 — complimentary above ₦250,000 |
| Nationwide delivery | 3–5 business days | ₦7,500 — complimentary above ₦250,000 |
| Studio pickup | Ready within 24 hours | Complimentary |

Orders placed before 2pm WAT on business days are dispatched the same day. You will receive tracking details as soon as your parcel leaves the studio.

## Returns & exchanges

- Unused bedding in its original, sealed packaging may be returned or exchanged within **7 days** of delivery.
- For hygiene reasons, opened perfumes, mists, pillowcases and chai cannot be returned.
- If anything arrives damaged or incorrect, message us within 48 hours with a photo and we will make it right at no cost to you.

To start a return, contact our concierge on WhatsApp or through the contact page with your order reference.

## Refunds

Approved refunds are issued to the original payment method via Paystack within 5–10 business days of the returned item reaching our studio.`,
  },
  privacy: {
    title: 'Privacy Policy',
    intro: 'Your privacy is part of the experience.',
    seoDescription: 'How Marzeis collects, uses and protects your personal data.',
    body: `## What we collect

When you place an order we collect your name, email address, phone number and delivery address so we can fulfil and deliver it. If you join our newsletter we store your email address. If you contact us, we keep your message so we can reply.

## Payments

Payments are processed by **Paystack**. Your card details are entered on Paystack's secure, PCI-DSS compliant checkout and are never seen or stored by Marzeis.

## How we use your data

- To process, deliver and support your orders
- To send order updates by email, SMS or WhatsApp
- To send our newsletter, if you have opted in — you can unsubscribe at any time

We never sell your personal data.

## Your rights

In line with the Nigeria Data Protection Act 2023, you may request access to, correction of, or deletion of your personal data at any time by contacting us.

## Cookies

We use essential cookies to keep your bag and preferences, and privacy-friendly analytics to understand how our site is used.`,
  },
  terms: {
    title: 'Terms of Service',
    intro: 'The fine print, written plainly.',
    seoDescription: 'Terms and conditions for shopping with Marzeis.',
    body: `## Orders

By placing an order you confirm that the details you provide are accurate. An order is accepted once payment has been confirmed by Paystack and you receive an order confirmation.

## Pricing & availability

All prices are shown in Nigerian Naira and include applicable taxes. We make every effort to keep stock levels accurate; if an item becomes unavailable after you order, we will contact you and offer an alternative or a full refund.

## Product information

Colours may vary slightly between screens. Fragrance performance varies with skin chemistry and climate.

## Liability

To the extent permitted by law, our liability for any order is limited to the amount paid for that order.

## Contact

Questions about these terms? Reach our concierge through the contact page or on WhatsApp.`,
  },
  contact: {
    title: 'Contact the Atelier',
    intro: 'Our concierge team is here to help you choose, gift, or simply talk thread counts.',
    seoDescription: 'Contact Marzeis — WhatsApp concierge, email and studio details.',
    body: '',
  },
}
