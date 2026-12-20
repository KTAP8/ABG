import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CatalogImage } from '../../lib/api'
import { sortVariantsBySize } from '../../lib/sizes'
import { Confirm } from './shared'
import { MoveButtons, SortableList, arrayMove, useSortableRow } from './sortable'
import { Button } from '@/components/admin/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui/card'
import { Input } from '@/components/admin/ui/input'

function PhotoRow({
  id,
  image,
  index,
  count,
  onAlt,
  onMove,
  onRemove,
}: {
  id: string
  image: CatalogImage
  index: number
  count: number
  onAlt: (value: string) => void
  onMove: (from: number, to: number) => void
  onRemove: () => void
}) {
  const { t } = useTranslation()
  const { setNodeRef, style, handle } = useSortableRow(id)
  return (
    <li ref={setNodeRef} style={style} className="flex items-center gap-2 rounded-md border bg-background p-2">
      {handle}
      <span className="w-4 text-xs text-muted-foreground">{index + 1}</span>
      <img src={image.url} alt="" className="h-20 w-15 shrink-0 rounded-sm bg-muted object-cover" />
      <Input
        className="min-w-0 flex-1"
        aria-label={t('admin.catalog.alt')}
        placeholder={t('admin.catalog.alt')}
        value={image.alt_text ?? ''}
        onChange={(event) => onAlt(event.target.value)}
      />
      <MoveButtons index={index} count={count} onMove={onMove} />
      <Confirm
        title={t('admin.catalog.photo_remove_confirm')}
        action={t('admin.catalog.photo_remove')}
        onConfirm={onRemove}
      >
        <Button variant="ghost" size="icon-sm" aria-label={t('admin.catalog.photo_remove')}>
          <Trash2 />
        </Button>
      </Confirm>
    </li>
  )
}

/** A list of photos in one set. All edits are reported as the set's new list. */
function PhotoList({
  size,
  photos,
  onChange,
}: {
  size: string | null
  photos: CatalogImage[]
  onChange: (next: CatalogImage[]) => void
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState('')
  const [invalid, setInvalid] = useState(false)
  const url = draft.trim()
  const valid = url.startsWith('https://')

  // New photos have no id yet, so number repeats of a URL to keep keys stable while dragging.
  const seen = new Map<string, number>()
  const ids = photos.map((image) => {
    if (image.id) return image.id
    const count = seen.get(image.url) ?? 0
    seen.set(image.url, count + 1)
    return `${image.url}#${count}`
  })
  const move = (from: number, to: number) => onChange(arrayMove(photos, from, to))

  function add() {
    setInvalid(!valid)
    if (!valid) return
    onChange([...photos, { url, alt_text: '', position: null, size }])
    setDraft('')
  }

  return (
    <div className="space-y-3">
      <SortableList ids={ids} onMove={move}>
        <ul className="space-y-2">
          {photos.map((image, index) => (
            <PhotoRow
              key={ids[index]}
              id={ids[index]}
              image={image}
              index={index}
              count={photos.length}
              onAlt={(alt_text) => onChange(photos.map((row, i) => (i === index ? { ...row, alt_text } : row)))}
              onMove={move}
              onRemove={() => onChange(photos.filter((_, i) => i !== index))}
            />
          ))}
        </ul>
      </SortableList>
      <div className="flex gap-2">
        <Input
          type="url"
          value={draft}
          aria-invalid={invalid}
          aria-label={t('admin.catalog.photo_url')}
          placeholder={t('admin.catalog.photo_url')}
          onChange={(event) => {
            setDraft(event.target.value)
            setInvalid(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') add()
          }}
        />
        <Button variant="outline" onClick={add} disabled={!url}>
          <Plus />
          {t('admin.catalog.add_photo')}
        </Button>
      </div>
      {invalid && <p className="text-sm text-destructive">{t('admin.catalog.invalid_photo')}</p>}
      {valid && (
        <img src={url} alt={t('admin.photo_preview')} className="h-40 rounded-md border bg-muted object-contain" />
      )}
    </div>
  )
}

/**
 * The product's photos, split into the main set (no size) and optional per-size sets.
 * The data stays one flat list; a photo's `size` says which set it is in.
 */
export function PhotoSets({
  images,
  sizes,
  onChange,
}: {
  images: CatalogImage[]
  /** Sizes of the product's variants. */
  sizes: string[]
  onChange: (images: CatalogImage[]) => void
}) {
  const { t } = useTranslation()
  // Sets opened in the admin that have no photos yet. Empty sets aren't saved.
  const [opened, setOpened] = useState<string[]>([])

  const names = sortVariantsBySize(
    Array.from(new Set(sizes.map((size) => size.trim()).filter(Boolean))).map((size) => ({ size })),
  ).map((row) => row.size)
  const setOf = (size: string | null) => images.filter((image) => (image.size || null) === size)
  const main = setOf(null)
  const usedSizes = Array.from(new Set(images.map((image) => image.size).filter(Boolean))) as string[]
  const sized = names.filter((size) => usedSizes.includes(size) || opened.includes(size))
  const orphans = usedSizes.filter((size) => !names.includes(size))
  const available = names.length > 1 ? names.filter((size) => !sized.includes(size)) : []
  const showSets = sized.length > 0 || orphans.length > 0 || available.length > 0

  // Main photos stay first, so position 0 is the shop card photo.
  function replaceSet(size: string | null, next: CatalogImage[]) {
    const others = images.filter((image) => (image.size || null) !== size)
    onChange(size === null ? [...next, ...others] : [...others, ...next])
  }

  function removeSet(size: string) {
    setOpened((current) => current.filter((item) => item !== size))
    replaceSet(size, [])
  }

  function copyMain(size: string) {
    replaceSet(
      size,
      main.map((image) => ({ url: image.url, alt_text: image.alt_text, position: null, size })),
    )
  }

  function moveToMain(size: string) {
    onChange([
      ...main,
      ...setOf(size).map((image) => ({ ...image, size: null })),
      ...images.filter((image) => image.size && image.size !== size),
    ])
  }

  const removeButton = (size: string) => {
    const hasPhotos = setOf(size).length > 0
    const button = (
      <Button variant="ghost" size="sm" onClick={hasPhotos ? undefined : () => removeSet(size)}>
        {t('admin.catalog.photo_set_remove')}
      </Button>
    )
    if (!hasPhotos) return button
    return (
      <Confirm
        title={t('admin.catalog.photo_set_remove_confirm', { size })}
        action={t('admin.catalog.photo_set_remove')}
        onConfirm={() => removeSet(size)}
      >
        {button}
      </Confirm>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{showSets ? t('admin.catalog.photos_main') : t('admin.catalog.photos')}</CardTitle>
        </CardHeader>
        <CardContent>
          <PhotoList size={null} photos={main} onChange={(next) => replaceSet(null, next)} />
        </CardContent>
      </Card>

      {sized.map((size) => (
        <Card key={size}>
          <CardHeader className="flex items-center justify-between gap-3">
            <CardTitle>{t('admin.catalog.photo_set', { size })}</CardTitle>
            {removeButton(size)}
          </CardHeader>
          <CardContent className="space-y-3">
            {setOf(size).length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{t('admin.catalog.photo_set_empty', { size })}</p>
                {main.length > 0 && (
                  <Button variant="outline" onClick={() => copyMain(size)}>
                    {t('admin.catalog.photo_set_copy')}
                  </Button>
                )}
              </div>
            )}
            <PhotoList size={size} photos={setOf(size)} onChange={(next) => replaceSet(size, next)} />
          </CardContent>
        </Card>
      ))}

      {orphans.map((size) => (
        <Card key={size} className="border-destructive">
          <CardContent className="space-y-3">
            <p className="text-sm text-destructive">
              {t('admin.catalog.photo_set_orphan', { size, count: setOf(size).length })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => moveToMain(size)}>
                {t('admin.catalog.photo_set_to_main')}
              </Button>
              {removeButton(size)}
            </div>
          </CardContent>
        </Card>
      ))}

      {available.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {available.map((size) => (
            <Button key={size} variant="outline" onClick={() => setOpened((current) => [...current, size])}>
              <Plus />
              {t('admin.catalog.photo_set_add', { size })}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
