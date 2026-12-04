import { relations } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const roleEnum = pgEnum('role', ['admin', 'staff'])
/** Keep in step with DEPARTMENTS in src/lib/departments.ts (the typecheck enforces it). */
export const departmentEnum = pgEnum('department', ['bedding', 'perfume', 'chai'])
export const productStatusEnum = pgEnum('product_status', ['draft', 'published', 'archived'])
export const mediaTypeEnum = pgEnum('media_type', ['image', 'video'])
export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'failed',
])
export const postStatusEnum = pgEnum('post_status', ['draft', 'published'])
export const discountTypeEnum = pgEnum('discount_type', ['percent', 'fixed', 'free_shipping'])

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').notNull().default('staff'),
  active: boolean('active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  ...timestamps,
})

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  department: departmentEnum('department').notNull(),
  description: text('description').notNull().default(''),
  imageUrl: text('image_url'),
  sortOrder: integer('sort_order').notNull().default(0),
  ...timestamps,
})

/** Structured, department-specific product details. */
export type ProductDetails = {
  /** Perfume: olfactive pyramid */
  notes?: { top: string[]; heart: string[]; base: string[] }
  concentration?: string
  family?: string
  longevity?: string
  sillage?: string
  /** Bedding */
  material?: string
  threadCount?: string
  weave?: string
  dimensions?: string
  colours?: string[]
  /** Chai */
  blend?: string
  ingredients?: string[]
  caffeine?: string
  brewing?: string[]
  netWeight?: string
  servings?: string
  /** Shared */
  highlights?: string[]
  care?: string[]
  origin?: string
}

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    department: departmentEnum('department').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    tagline: text('tagline').notNull().default(''),
    description: text('description').notNull().default(''),
    /** Minor currency units (kobo). */
    price: integer('price').notNull(),
    compareAtPrice: integer('compare_at_price'),
    stock: integer('stock').notNull().default(0),
    sku: text('sku'),
    status: productStatusEnum('status').notNull().default('draft'),
    featured: boolean('featured').notNull().default(false),
    isNew: boolean('is_new').notNull().default(false),
    badge: text('badge'),
    details: jsonb('details').$type<ProductDetails>().notNull().default({}),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    ...timestamps,
  },
  (t) => [
    index('products_status_idx').on(t.status),
    index('products_department_idx').on(t.department),
    index('products_category_idx').on(t.categoryId),
  ],
)

export const productMedia = pgTable(
  'product_media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    type: mediaTypeEnum('type').notNull().default('image'),
    alt: text('alt').notNull().default(''),
    posterUrl: text('poster_url'),
    width: integer('width'),
    height: integer('height'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('product_media_product_idx').on(t.productId)],
)

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    /** Overrides product price when set (minor units). */
    price: integer('price'),
    stock: integer('stock').notNull().default(0),
    sku: text('sku'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('product_variants_product_idx').on(t.productId)],
)

export type OrderItem = {
  productId: string
  variantId: string | null
  name: string
  variantName: string | null
  slug: string
  image: string | null
  unitPrice: number
  quantity: number
}

export type ShippingAddress = {
  line1: string
  line2?: string
  city: string
  state: string
  country: string
  notes?: string
}

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reference: text('reference').notNull().unique(),
    email: text('email').notNull(),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    shippingAddress: jsonb('shipping_address').$type<ShippingAddress>().notNull(),
    deliveryMethod: text('delivery_method').notNull(),
    items: jsonb('items').$type<OrderItem[]>().notNull(),
    subtotal: integer('subtotal').notNull(),
    /** Code applied at checkout (upper-case) and the amount it took off the subtotal, in minor units. */
    discountCode: text('discount_code'),
    discount: integer('discount').notNull().default(0),
    shippingFee: integer('shipping_fee').notNull().default(0),
    total: integer('total').notNull(),
    currency: text('currency').notNull().default('NGN'),
    status: orderStatusEnum('status').notNull().default('pending'),
    channel: text('channel'),
    paystackAccessCode: text('paystack_access_code'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    stockCommitted: boolean('stock_committed').notNull().default(false),
    internalNotes: text('internal_notes'),
    ...timestamps,
  },
  (t) => [index('orders_status_idx').on(t.status), index('orders_email_idx').on(t.email)],
)

/**
 * Discount codes. `value` is a percentage (1–100) for `percent`, minor units for `fixed`, and unused
 * for `free_shipping`. `usedCount` counts paid orders only (see commitStock / restock in lib/orders.ts).
 */
export const discountCodes = pgTable('discount_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  description: text('description').notNull().default(''),
  type: discountTypeEnum('type').notNull(),
  value: integer('value').notNull().default(0),
  minSubtotal: integer('min_subtotal').notNull().default(0),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  active: boolean('active').notNull().default(true),
  ...timestamps,
})

/** Key/value store for editable site content & settings. */
export const contentBlocks = pgTable('content_blocks', {
  key: text('key').primaryKey(),
  data: jsonb('data').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid('updated_by'),
})

export const posts = pgTable('posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  excerpt: text('excerpt').notNull().default(''),
  coverUrl: text('cover_url'),
  body: text('body').notNull().default(''),
  status: postStatusEnum('status').notNull().default('draft'),
  authorName: text('author_name').notNull().default('Marzeis Atelier'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  ...timestamps,
})

export const subscribers = pgTable('subscribers', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  source: text('source').notNull().default('footer'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  subject: text('subject').notNull().default(''),
  message: text('message').notNull(),
  handled: boolean('handled').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const activity = pgTable(
  'activity',
  {
    id: serial('id').primaryKey(),
    userId: uuid('user_id'),
    userName: text('user_name').notNull(),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    summary: text('summary').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('activity_created_idx').on(t.createdAt)],
)

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}))

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  media: many(productMedia),
  variants: many(productVariants),
}))

export const productMediaRelations = relations(productMedia, ({ one }) => ({
  product: one(products, { fields: [productMedia.productId], references: [products.id] }),
}))

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
}))

export type User = typeof users.$inferSelect
export type Category = typeof categories.$inferSelect
export type Product = typeof products.$inferSelect
export type ProductMedia = typeof productMedia.$inferSelect
export type ProductVariant = typeof productVariants.$inferSelect
export type Order = typeof orders.$inferSelect
export type Post = typeof posts.$inferSelect
export type Subscriber = typeof subscribers.$inferSelect
export type Message = typeof messages.$inferSelect
export type Activity = typeof activity.$inferSelect
export type DiscountCode = typeof discountCodes.$inferSelect
