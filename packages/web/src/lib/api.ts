import { getAccessToken } from './auth'

function getApiUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL as string | undefined
  if (!envUrl) return '/api'
  const trimmed = envUrl.replace(/\/$/, '')
  if (trimmed.endsWith('/api')) return trimmed
  return `${trimmed}/api`
}

const API_URL = getApiUrl()

async function authHeaders(): Promise<HeadersInit> {
  const token = await getAccessToken()
  if (!token) throw new Error('Not authenticated')
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export interface Drop {
  id: string
  slug: string
  name: string
  name_th?: string
  description?: string
  description_th?: string
  drop_at: string
  is_active: boolean
  google_form_url?: string
  created_at: string
  products?: Product[]
}

export interface ProductSpec {
  id: string
  product_id: string
  label: string
  value: string
  position: number
}

export interface ProductSizeChartRow {
  id: string
  product_id?: string | null
  size: string
  bust?: string | null
  length?: string | null
  sleeve_length?: string | null
  shoulder?: string | null
  position?: number | null
}

export interface Product {
  id: string
  slug: string
  name: string
  name_th?: string
  description?: string
  description_th?: string
  size_guide?: string | null
  care?: string | null
  price: number
  drop_id?: string
  category?: string
  gender?: string
  is_active: boolean
  google_form_url?: string
  shop_position?: number | null
  shop_featured?: boolean
  created_at: string
  variants?: ProductVariant[]
  images?: ProductImage[]
  specs?: ProductSpec[]
  size_chart?: ProductSizeChartRow[]
}

export interface ProductVariant {
  id: string
  product_id: string
  size: string
  color?: string
  sku?: string
  stock: number
  created_at: string
}

export interface ProductImage {
  id: string
  product_id: string
  url: string
  position: number
  alt_text?: string
  color?: string
  size?: string | null
}

export interface UserProfile {
  user_id: string
  email: string
  display_name: string | null
  heard_from: string | null
  shop_for: string | null
  notify_channel: string | null
  line_id: string | null
  onboarding_completed_at: string | null
  created_at: string | null
  updated_at: string | null
}

export interface MeResponse {
  user: {
    id: string
    email: string | null
    name: string | null
  }
  profile: UserProfile | null
  needs_onboarding: boolean
}

export function sortShopProducts<T extends { shop_position?: number | null }>(products: T[]): T[] {
  return [...products].sort((a, b) => {
    if (a.shop_position == null && b.shop_position == null) return 0
    if (a.shop_position == null) return 1
    if (b.shop_position == null) return -1
    return a.shop_position - b.shop_position
  })
}

export interface CatalogVariant {
  id?: string
  sku?: string | null
  size: string
  color: string | null
  stock: number | null
}

export interface CatalogImage {
  id?: string
  url: string
  position: number | null
  alt_text: string | null
  size?: string | null
}

export interface CatalogSpec {
  id: string
  label: string
  value: string
  position: number | null
}

export interface CatalogSizeChartRow {
  id?: string
  size: string
  bust: string | null
  length: string | null
  sleeve_length: string | null
  shoulder: string | null
}

export interface CatalogProduct {
  id: string
  slug: string
  name: string
  name_th: string | null
  description: string | null
  description_th: string | null
  size_guide: string | null
  price: number
  category: string | null
  gender: string | null
  is_active: boolean | null
  drop_id: string | null
  variants: CatalogVariant[]
  images: CatalogImage[]
  specs: CatalogSpec[]
  size_chart: CatalogSizeChartRow[]
}

export interface CatalogDrop {
  id: string
  slug: string
  name: string
  name_th: string | null
  description: string | null
  description_th: string | null
  drop_at: string
  is_active: boolean | null
  products: CatalogProduct[]
}

export interface CatalogResponse {
  drops: CatalogDrop[]
  loose: CatalogProduct[]
}

export async function getCatalog(): Promise<CatalogResponse> {
  const res = await fetch(`${API_URL}/admin/catalog`)
  if (!res.ok) throw new Error('catalog_failed')
  return res.json()
}

export async function saveCatalogDrop(drop: {
  id: string
  name: string
  name_th: string | null
  description: string | null
  description_th: string | null
  drop_at: string
  is_active: boolean
}): Promise<void> {
  const res = await fetch(`${API_URL}/admin/catalog`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'drop', ...drop }),
  })
  if (!res.ok) throw new Error('catalog_failed')
}

export async function saveCatalogProduct(product: CatalogProduct): Promise<CatalogProduct> {
  const res = await fetch(`${API_URL}/admin/catalog`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'product',
      id: product.id,
      name: product.name,
      name_th: product.name_th,
      description: product.description,
      description_th: product.description_th,
      size_guide: product.size_guide,
      price: product.price,
      category: product.category || 'accessories',
      gender: product.gender || 'unisex',
      is_active: product.is_active !== false,
      drop_id: product.drop_id,
      variants: product.variants
        .filter((variant) => variant.size.trim())
        .map((variant) => ({
          ...(variant.id ? { id: variant.id } : {}),
          size: variant.size.trim(),
          color: variant.color?.trim() ? variant.color.trim() : null,
          stock: variant.stock ?? 0,
        })),
      images: product.images.map((image) => ({
        id: image.id,
        url: image.url,
        alt_text: image.alt_text,
        size: image.size ?? null,
      })),
      size_chart: product.size_chart.map((row) => ({
        id: row.id,
        size: row.size.trim(),
        bust: row.bust?.trim() ? row.bust.trim() : null,
        length: row.length?.trim() ? row.length.trim() : null,
        sleeve_length: row.sleeve_length?.trim() ? row.sleeve_length.trim() : null,
        shoulder: row.shoulder?.trim() ? row.shoulder.trim() : null,
      })),
    }),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? 'catalog_failed')
  }
  const body = (await res.json()) as { product: CatalogProduct }
  return body.product
}

export async function saveShopOrder(items: { id: string; featured: boolean }[]): Promise<void> {
  const res = await fetch(`${API_URL}/admin/shop-order`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  if (!res.ok) throw new Error('shop_order_failed')
}

export async function getDrops(params?: { category?: string; gender?: string }): Promise<Drop[]> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.append('category', params.category)
  if (params?.gender) searchParams.append('gender', params.gender)

  const url = `${API_URL}/drops${searchParams.toString() ? '?' + searchParams.toString() : ''}`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch drops')
  return res.json()
}

export async function getDrop(slug: string): Promise<Drop> {
  const res = await fetch(`${API_URL}/drops/${slug}`)
  if (!res.ok) throw new Error('Failed to fetch drop')
  return res.json()
}

export async function getProduct(slug: string): Promise<Product> {
  const res = await fetch(`${API_URL}/products/${slug}`)
  if (!res.ok) throw new Error('Failed to fetch product')
  return res.json()
}

export async function joinWaitlist(data: {
  email: string
  drop_id?: string
  phone?: string
  campus?: string
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_URL}/waitlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to join waitlist')
  return res.json()
}

export async function submitIykyk(data: {
  name: string
  email: string
  ig_handle?: string
}): Promise<{ success: boolean; discount_code: string; discount_percent: number }> {
  const res = await fetch(`${API_URL}/iykyk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to submit')
  return res.json()
}

export async function getMe(): Promise<MeResponse> {
  const headers = await authHeaders()
  const res = await fetch(`${API_URL}/me`, { headers })
  if (!res.ok) throw new Error('Failed to fetch profile')
  return res.json()
}

export async function submitOnboarding(data: {
  heard_from: string
  shop_for: string
  notify_channel: string
  email?: string
  display_name?: string
  line_id?: string
}): Promise<{ profile: UserProfile; needs_onboarding: boolean }> {
  const headers = await authHeaders()
  const res = await fetch(`${API_URL}/me/onboarding`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to save onboarding')
  return res.json()
}

export async function updateProfile(data: {
  heard_from?: string
  shop_for?: string
  notify_channel?: string
  display_name?: string | null
  line_id?: string | null
}): Promise<{ profile: UserProfile }> {
  const headers = await authHeaders()
  const res = await fetch(`${API_URL}/me`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to update profile')
  return res.json()
}

export interface CartItem {
  id: string
  cart_id: string
  variant_id: string
  quantity: number
  available_stock: number
  size: string
  color: string | null
  sku: string | null
  product_id: string
  product_slug: string
  product_name: string
  product_name_th: string | null
  price: number
  image_url: string | null
  sold_out: boolean
}

export interface CartResponse {
  id: string | null
  items: CartItem[]
  item_count: number
  subtotal: number
}

type CartHeaderOptions = {
  /** When signed in, send Bearer only (no guest header). */
  signedIn: boolean
  /** Guest UUID — only sent when not signed in. */
  guestId: string | null
  /** Require auth token (merge). */
  requireAuth?: boolean
}

async function cartHeaders(opts: CartHeaderOptions): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (opts.signedIn || opts.requireAuth) {
    const token = await getAccessToken()
    if (!token) {
      if (opts.requireAuth) throw new Error('Not authenticated')
    } else {
      headers.Authorization = `Bearer ${token}`
    }
  }

  // Guest header only for guest CRUD — never alongside signed-in normal requests
  if (!opts.signedIn && opts.guestId) {
    headers['X-Guest-Cart-Id'] = opts.guestId
  }

  return headers
}

export async function getCart(opts: CartHeaderOptions): Promise<CartResponse> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/cart`, { headers })
  if (!res.ok) throw new Error('Failed to fetch cart')
  return res.json()
}

export async function addCartItem(
  variantId: string,
  quantity: number,
  opts: CartHeaderOptions,
): Promise<CartResponse> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/cart/items`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ variant_id: variantId, quantity }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error((body as { error?: string }).error || 'Failed to add to cart')
  }
  return res.json()
}

export async function updateCartItem(
  itemId: string,
  quantity: number,
  opts: CartHeaderOptions,
): Promise<CartResponse> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/cart/items/${itemId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ quantity }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error((body as { error?: string }).error || 'Failed to update cart')
  }
  return res.json()
}

export async function removeCartItem(itemId: string, opts: CartHeaderOptions): Promise<CartResponse> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/cart/items/${itemId}`, {
    method: 'DELETE',
    headers,
  })
  if (!res.ok) throw new Error('Failed to remove cart item')
  return res.json()
}

export async function clearCart(opts: CartHeaderOptions): Promise<CartResponse> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/cart`, {
    method: 'DELETE',
    headers,
  })
  if (!res.ok) throw new Error('Failed to clear cart')
  return res.json()
}

/** Merge guest cart into user cart. Auth required. Guest id in body only. */
export async function mergeCart(guestId: string): Promise<CartResponse> {
  const headers = await cartHeaders({ signedIn: true, guestId: null, requireAuth: true })
  const res = await fetch(`${API_URL}/cart/merge`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ guest_id: guestId }),
  })
  if (!res.ok) throw new Error('Failed to merge cart')
  return res.json()
}

export interface CheckoutQuote {
  subtotal: number
  discount: number
  bundleDiscount: number
  couponDiscount: number
  couplePairs: number
  bestiePairs: number
  shipping: number
  total: number
  freeShippingThreshold: number
  freeShippingRemaining: number
}

export interface CheckoutOrder {
  status: string
  email: string | null
  subtotal: number
  discount: number
  shipping: number
  total: number
  items: {
    product_name: string
    size: string
    color: string | null
    quantity: number
    unit_price: number
  }[]
  survey?: { status: string } | null
}

async function checkoutError(res: Response, fallback: string) {
  const body = await res.json().catch(() => ({}))
  const code = (body as { error?: string }).error
  const error = new Error(code || fallback)
  return error
}

export async function quoteCheckout(
  couponCode: string | undefined,
  opts: CartHeaderOptions,
): Promise<CheckoutQuote> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/checkout/quote`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ coupon_code: couponCode || undefined }),
  })
  if (!res.ok) throw await checkoutError(res, 'quote_failed')
  return res.json()
}

export async function createCheckoutSession(
  couponCode: string | undefined,
  opts: CartHeaderOptions,
  analyticsId?: string,
): Promise<{ url: string }> {
  const headers = await cartHeaders(opts)
  const res = await fetch(`${API_URL}/checkout/session`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ coupon_code: couponCode || undefined, analytics_id: analyticsId }),
  })
  if (!res.ok) throw await checkoutError(res, 'checkout_failed')
  return res.json()
}

export async function getCheckoutOrder(sessionId: string): Promise<CheckoutOrder> {
  const res = await fetch(`${API_URL}/checkout/orders/${encodeURIComponent(sessionId)}`)
  if (!res.ok) throw await checkoutError(res, 'order_not_found')
  return res.json()
}

export async function saveCheckoutSurvey(
  sessionId: string,
  payload: {
    status: 'partial' | 'completed' | 'skipped'
    answers: Record<string, string | undefined>
  },
): Promise<void> {
  const res = await fetch(`${API_URL}/checkout/orders/${encodeURIComponent(sessionId)}/survey`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw await checkoutError(res, 'survey_failed')
}
