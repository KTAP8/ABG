/**
 * The photos to show for a size: that size's own set, else the main set (no size),
 * else everything, so a product with photos is never blank.
 * Mirrors web/src/lib/product-images.ts.
 */
export function imagesFor<T extends { size: string | null }>(images: T[], size?: string | null): T[] {
  const own = size ? images.filter((image) => image.size === size) : []
  if (own.length) return own
  const main = images.filter((image) => !image.size)
  return main.length ? main : images
}
