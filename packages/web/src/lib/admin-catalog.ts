import type { CatalogDrop, CatalogProduct, CatalogResponse } from './api'

export const CATEGORIES = ['tops', 'bottoms', 'accessories'] as const
export const GENDERS = ['men', 'women', 'unisex'] as const

export type ProductTab = 'details' | 'stock' | 'photos' | 'size'

/** A problem found before saving: a locale key suffix under `admin.errors`, and where to fix it. */
export interface Problem {
  code: string
  tab: ProductTab
}

export function toLocalInput(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function textOrNull(value: string | null) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function normalizeProduct(product: CatalogProduct): CatalogProduct {
  return {
    ...product,
    size_guide: product.size_guide ?? null,
    size_chart: (product.size_chart ?? []).map((row) => ({
      id: row.id,
      size: row.size,
      bust: row.bust ?? null,
      length: row.length ?? null,
      sleeve_length: row.sleeve_length ?? null,
      shoulder: row.shoulder ?? null,
    })),
  }
}

export function normalizeCatalog(catalog: CatalogResponse): CatalogResponse {
  return {
    drops: catalog.drops.map((drop) => ({ ...drop, products: drop.products.map(normalizeProduct) })),
    loose: catalog.loose.map(normalizeProduct),
  }
}

export function allProducts(catalog: CatalogResponse): CatalogProduct[] {
  return [...catalog.drops.flatMap((drop) => drop.products), ...catalog.loose]
}

/** Puts a saved product back where its drop says it belongs. */
export function placeProduct(catalog: CatalogResponse, product: CatalogProduct): CatalogResponse {
  const without = (items: CatalogProduct[]) => items.filter((item) => item.id !== product.id)
  const byName = (items: CatalogProduct[]) => items.sort((a, b) => a.name.localeCompare(b.name))
  const drops = catalog.drops.map((drop) => ({ ...drop, products: without(drop.products) }))
  const loose = without(catalog.loose)
  const drop = drops.find((item) => item.id === product.drop_id)
  if (drop) {
    drop.products = byName([...drop.products, product])
    return { drops, loose }
  }
  return { drops, loose: byName([...loose, product]) }
}

/** The product as it should be sent to the server. */
export function cleanProduct(product: CatalogProduct): CatalogProduct {
  return normalizeProduct({
    ...product,
    name: product.name.trim(),
    name_th: textOrNull(product.name_th),
    description: textOrNull(product.description),
    description_th: textOrNull(product.description_th),
    size_guide: textOrNull(product.size_guide),
    category: product.category || 'accessories',
    gender: GENDERS.includes(product.gender as (typeof GENDERS)[number]) ? product.gender : 'unisex',
    is_active: product.is_active !== false,
    size_chart: product.size_chart.filter((row) => row.size.trim()),
  })
}

export function cleanDrop(drop: CatalogDrop) {
  return {
    id: drop.id,
    name: drop.name.trim(),
    name_th: textOrNull(drop.name_th),
    description: textOrNull(drop.description),
    description_th: textOrNull(drop.description_th),
    drop_at: drop.drop_at,
    is_active: Boolean(drop.is_active),
  }
}

const inRange = (value: number, max: number) => Number.isInteger(value) && value >= 0 && value <= max

/** Mirrors the limits in server/src/routes/catalog.ts, so mistakes are named before saving. */
export function findProblem(product: CatalogProduct): Problem | null {
  if (!product.name.trim()) return { code: 'name_required', tab: 'details' }
  if (!inRange(product.price, 1_000_000)) return { code: 'price_invalid', tab: 'details' }

  if (!product.variants.length) return { code: 'variant_last', tab: 'stock' }
  if (product.variants.some((row) => !row.size.trim())) return { code: 'variant_size_required', tab: 'stock' }
  if (product.variants.some((row) => !inRange(row.stock ?? 0, 100_000))) {
    return { code: 'stock_invalid', tab: 'stock' }
  }
  const pairs = product.variants.map(
    (row) => `${row.size.trim().toLowerCase()}|${row.color?.trim().toLowerCase() ?? ''}`,
  )
  if (new Set(pairs).size !== pairs.length) return { code: 'variant_duplicate_pair', tab: 'stock' }

  const sizes = new Set(product.variants.map((row) => row.size.trim()))
  if (product.images.some((image) => image.size && !sizes.has(image.size))) {
    return { code: 'photo_size_unknown', tab: 'photos' }
  }

  // Rows that are completely blank are dropped; measurements without a size would be lost silently.
  const unnamed = product.size_chart.some(
    (row) =>
      !row.size.trim() &&
      [row.bust, row.length, row.sleeve_length, row.shoulder].some((value) => value?.trim()),
  )
  if (unnamed) return { code: 'chart_size_required', tab: 'size' }
  return null
}

export function errorTab(code: string): ProductTab | null {
  if (code.startsWith('variant_')) return 'stock'
  if (code === 'photo_size_unknown') return 'photos'
  return null
}

export function totalStock(product: CatalogProduct) {
  return product.variants.reduce((sum, row) => sum + (row.stock || 0), 0)
}

export function priceLabel(price: number) {
  return `฿${price.toLocaleString('th-TH')}`
}
