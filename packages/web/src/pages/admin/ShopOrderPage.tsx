import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCatalog } from '../../components/admin/CatalogProvider'
import { LoadState, PageHeader, SaveBar } from '../../components/admin/shared'
import { MoveButtons, SortableList, arrayMove, useSortableRow } from '../../components/admin/sortable'
import { priceLabel } from '../../lib/admin-catalog'
import { getDrops, saveShopOrder, sortShopProducts, type Product } from '../../lib/api'
import { mainImages } from '../../lib/product-images'
import { Label } from '@/components/admin/ui/label'
import { Switch } from '@/components/admin/ui/switch'

function ShopRow({
  item,
  index,
  count,
  disabled,
  onMove,
  onFeature,
}: {
  item: Product
  index: number
  count: number
  disabled: boolean
  onMove: (from: number, to: number) => void
  onFeature: (featured: boolean) => void
}) {
  const { t } = useTranslation()
  const { setNodeRef, style, handle } = useSortableRow(item.id)
  const image = mainImages(item.images)[0]
  return (
    <li ref={setNodeRef} style={style} className="flex items-center gap-3 rounded-md border bg-background p-2">
      {handle}
      <span className="w-6 text-xs text-muted-foreground">{index + 1}</span>
      {image ? (
        <img src={image.url} alt="" className="h-16 w-12 rounded-sm object-cover" />
      ) : (
        <span className="h-16 w-12 rounded-sm bg-muted" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{item.name}</span>
        <span className="block text-xs text-muted-foreground">{priceLabel(item.price)}</span>
      </span>
      <Label className="gap-2">
        <Switch checked={Boolean(item.shop_featured)} disabled={disabled} onCheckedChange={onFeature} />
        <span className="hidden sm:inline">{t('admin.shop.highlight')}</span>
        <span className="sr-only sm:hidden">{t('admin.shop.highlight')}</span>
      </Label>
      <MoveButtons index={index} count={count} onMove={onMove} />
    </li>
  )
}

export default function ShopOrderPage() {
  const { t } = useTranslation()
  const { shopDraft, setShopDraft } = useCatalog()
  const [saved, setSaved] = useState<Product[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const drops = await getDrops()
      setSaved(sortShopProducts(drops.flatMap((drop) => drop.products || [])))
    } catch (err) {
      console.error('Failed to load shop order', err)
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const items = shopDraft ?? saved
  if (!saved || !items) return <LoadState failed={failed} onRetry={() => void load()} />

  const key = (list: Product[]) => list.map((item) => `${item.id}:${Boolean(item.shop_featured)}`).join()
  const change = (next: Product[]) => {
    if (saving) return
    setShopDraft(key(next) === key(saved) ? null : next)
  }
  const move = (from: number, to: number) => change(arrayMove(items, from, to))

  async function save(list: Product[]) {
    setSaving(true)
    try {
      await saveShopOrder(list.map((item) => ({ id: item.id, featured: Boolean(item.shop_featured) })))
      setSaved(list.map((item, index) => ({ ...item, shop_position: index })))
      setShopDraft(null)
      toast.success(t('admin.shop.saved'))
    } catch (err) {
      console.error('Failed to save shop order', err)
      toast.error(t('admin.shop.error'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title={t('admin.shop.title')} note={t('admin.shop.note')} />
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('admin.shop.empty')}</p>
      ) : (
        <SortableList ids={items.map((item) => item.id)} onMove={move}>
          <ol className="space-y-2">
            {items.map((item, index) => (
              <ShopRow
                key={item.id}
                item={item}
                index={index}
                count={items.length}
                disabled={saving}
                onMove={move}
                onFeature={(shop_featured) =>
                  change(items.map((row) => (row.id === item.id ? { ...row, shop_featured } : row)))
                }
              />
            ))}
          </ol>
        </SortableList>
      )}
      <SaveBar
        dirty={shopDraft !== null}
        saving={saving}
        onSave={() => void save(items)}
        onDiscard={() => setShopDraft(null)}
      />
    </>
  )
}
