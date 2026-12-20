import type { ProductImage } from './api'

/**
 * The photos to show for a size: that size's own set, else the main set (no size),
 * else everything, so a product with photos is never blank.
 * Mirrors server/src/lib/images.ts.
 */
export function imagesFor<T extends Pick<ProductImage, 'size'>>(images: T[], size?: string | null): T[] {
  const own = size ? images.filter((image) => image.size === size) : []
  if (own.length) return own
  const main = images.filter((image) => !image.size)
  return main.length ? main : images
}

/** Shop cards, upsells and admin lists. */
export function mainImages<T extends Pick<ProductImage, 'size'>>(images: T[] | undefined): T[] {
  return imagesFor(images ?? [])
}
