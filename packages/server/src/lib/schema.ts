import {
  pgTable,
  text,
  uuid,
  boolean,
  timestamp,
  integer,
  unique,
} from 'drizzle-orm/pg-core'

export const drops = pgTable('drops', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  name: text('name').notNull(),
  name_th: text('name_th'),
  description: text('description'),
  description_th: text('description_th'),
  drop_at: timestamp('drop_at', { withTimezone: true }).notNull(),
  is_active: boolean('is_active').default(false),
  google_form_url: text('google_form_url'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const product_categories = pgTable('product_categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  name: text('name').notNull(),
  name_th: text('name_th'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').unique().notNull(),
  name: text('name').notNull(),
  name_th: text('name_th'),
  description: text('description'),
  description_th: text('description_th'),
  size_guide: text('size_guide'),
  care: text('care'),
  price: integer('price').notNull(), // THB in baht
  drop_id: uuid('drop_id').references(() => drops.id),
  category: text('category').default('accessories'),
  gender: text('gender').default('unisex'), // 'men', 'women', 'unisex'
  is_active: boolean('is_active').default(true),
  google_form_url: text('google_form_url'),
  shop_position: integer('shop_position'),
  shop_featured: boolean('shop_featured').notNull().default(false),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const product_specs = pgTable('product_specs', {
  id: uuid('id').primaryKey().defaultRandom(),
  product_id: uuid('product_id').references(() => products.id),
  label: text('label').notNull(),
  value: text('value').notNull(),
  position: integer('position').default(0),
})

export const product_size_chart = pgTable('product_size_chart', {
  id: uuid('id').primaryKey().defaultRandom(),
  product_id: uuid('product_id').references(() => products.id),
  size: text('size').notNull(),
  bust: text('bust'),
  length: text('length'),
  sleeve_length: text('sleeve_length'),
  shoulder: text('shoulder'),
  position: integer('position').default(0),
})

export const product_variants = pgTable('product_variants', {
  id: uuid('id').primaryKey().defaultRandom(),
  product_id: uuid('product_id').references(() => products.id),
  size: text('size').notNull(), // 'XS','S','M','L','XL','FREESIZE'
  color: text('color'),
  sku: text('sku').unique(),
  stock: integer('stock').default(0),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const product_images = pgTable('product_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  product_id: uuid('product_id').references(() => products.id),
  url: text('url').notNull(),
  position: integer('position').default(0),
  alt_text: text('alt_text'),
  color: text('color'),
  // NULL = the main set, used by every size without its own photos.
  size: text('size'),
})

export const waitlist = pgTable(
  'waitlist',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    drop_id: uuid('drop_id').references(() => drops.id),
    phone: text('phone'),
    campus: text('campus'),
    created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    unique_email_drop: unique().on(table.email, table.drop_id),
  }),
)

export const admin_users = pgTable('admin_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').unique().notNull(),
  name: text('name'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

/**
 * Source of truth for all discount codes (IYKYK + bulk outreach).
 * Flat: set discount_amount, leave discount_percent null.
 * Percent: set discount_percent + max_discount_amount, leave discount_amount null.
 * Free shipping: set free_shipping true (can combine with an amount/percent, or stand alone).
 */
export const coupons = pgTable('coupons', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').unique().notNull(),
  discount_amount: integer('discount_amount'),
  discount_percent: integer('discount_percent'),
  max_discount_amount: integer('max_discount_amount'),
  free_shipping: boolean('free_shipping').notNull().default(false),
  used_at: timestamp('used_at', { withTimezone: true }),
  /** Many redemptions. Single-use codes leave this false and burn used_at. */
  multi_use: boolean('multi_use').notNull().default(false),
  starts_at: timestamp('starts_at', { withTimezone: true }),
  expires_at: timestamp('expires_at', { withTimezone: true }),
  note: text('note'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const iykyk_signups = pgTable('iykyk_signups', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').unique().notNull(),
  ig_handle: text('ig_handle'),
  coupon_id: uuid('coupon_id')
    .notNull()
    .unique()
    .references(() => coupons.id),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

/** App-owned profile linked to neon_auth.user.id (no FK into managed schema). */
export const user_profiles = pgTable('user_profiles', {
  user_id: text('user_id').primaryKey(),
  email: text('email').notNull(),
  display_name: text('display_name'),
  heard_from: text('heard_from'), // ig|friend|facebook|found_myself
  shop_for: text('shop_for'), // men|women|both
  notify_channel: text('notify_channel'), // email|line|both
  line_id: text('line_id'),
  onboarding_completed_at: timestamp('onboarding_completed_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

/**
 * Cart identity: exactly one of user_id or guest_id (enforced in app code).
 * Cart contents live here — never in localStorage.
 */
export const carts = pgTable('carts', {
  id: uuid('id').primaryKey().defaultRandom(),
  user_id: text('user_id').unique(),
  guest_id: text('guest_id').unique(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})

export const cart_items = pgTable(
  'cart_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cart_id: uuid('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    variant_id: uuid('variant_id')
      .notNull()
      .references(() => product_variants.id),
    quantity: integer('quantity').notNull().default(1),
    created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    unique_cart_variant: unique().on(table.cart_id, table.variant_id),
  }),
)

/** Pending until Stripe confirms payment. Stock is held while status is pending. */
export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  stripe_session_id: text('stripe_session_id').unique(),
  cart_id: uuid('cart_id').references(() => carts.id, { onDelete: 'set null' }),
  user_id: text('user_id'),
  email: text('email'),
  status: text('status').notNull().default('pending'), // pending | paid | expired
  subtotal: integer('subtotal').notNull(),
  discount: integer('discount').notNull().default(0),
  shipping: integer('shipping').notNull(),
  total: integer('total').notNull(),
  coupon_id: uuid('coupon_id').references(() => coupons.id),
  shipping_name: text('shipping_name'),
  shipping_line1: text('shipping_line1'),
  shipping_line2: text('shipping_line2'),
  shipping_city: text('shipping_city'),
  shipping_state: text('shipping_state'),
  shipping_postal_code: text('shipping_postal_code'),
  shipping_country: text('shipping_country'),
  shipping_phone: text('shipping_phone'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const order_surveys = pgTable('order_surveys', {
  id: uuid('id').primaryKey().defaultRandom(),
  order_id: uuid('order_id')
    .notNull()
    .unique()
    .references(() => orders.id),
  hangout: text('hangout'),
  silhouette: text('silhouette'),
  line: text('line'),
  next_piece: text('next_piece'),
  heard_from: text('heard_from'),
  age_range: text('age_range'),
  language: text('language'),
  status: text('status').notNull().default('partial'), // partial | completed | skipped
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const order_items = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  order_id: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  variant_id: uuid('variant_id')
    .notNull()
    .references(() => product_variants.id),
  quantity: integer('quantity').notNull(),
  unit_price: integer('unit_price').notNull(),
  product_name: text('product_name').notNull(),
  size: text('size').notNull(),
  color: text('color'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow(),
})
