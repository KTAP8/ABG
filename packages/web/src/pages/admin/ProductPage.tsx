import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { useCatalog } from '../../components/admin/CatalogProvider'
import { PhotoSets } from '../../components/admin/PhotoSets'
import { DetailsTab } from '../../components/admin/product/DetailsTab'
import { SizeGuideTab } from '../../components/admin/product/SizeGuideTab'
import { StockTab } from '../../components/admin/product/StockTab'
import { LoadState, PageHeader, SaveBar } from '../../components/admin/shared'
import { errorTab, findProblem, type ProductTab } from '../../lib/admin-catalog'
import type { CatalogProduct } from '../../lib/api'
import { Label } from '@/components/admin/ui/label'
import { Switch } from '@/components/admin/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/admin/ui/tabs'

export default function ProductPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { catalog, products, productDrafts, failed, reload, updateProduct, discardProduct, saveProduct, saving } =
    useCatalog()
  const [tab, setTab] = useState<ProductTab>('details')
  // Refetch before editing so stock is current. An existing draft is shown straight away.
  const [fresh, setFresh] = useState(Boolean(productDrafts[id]))

  useEffect(() => {
    void reload().finally(() => setFresh(true))
  }, [reload])

  const draft = productDrafts[id]
  const product = draft ?? products.find((item) => item.id === id)
  const back = (
    <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
      <ArrowLeft className="size-4" />
      {t('admin.products')}
    </Link>
  )

  if (!catalog || !fresh) return <LoadState failed={failed} onRetry={() => void reload()} />
  if (!product) {
    return (
      <>
        {back}
        <p className="text-sm text-muted-foreground">{t('admin.not_found')}</p>
      </>
    )
  }

  const onChange = (patch: Partial<CatalogProduct>) => updateProduct(id, patch)
  const active = product.is_active !== false
  const busy = Boolean(saving[id])

  async function save(current: CatalogProduct) {
    const problem = findProblem(current)
    if (problem) {
      setTab(problem.tab)
      toast.error(t(`admin.errors.${problem.code}`, { defaultValue: t(`admin.catalog.errors.${problem.code}`) }))
      return
    }
    try {
      await saveProduct(id)
      toast.success(t('admin.catalog.saved'))
    } catch (err) {
      console.error('Failed to save product', err)
      const code = err instanceof Error ? err.message : 'catalog_failed'
      const where = errorTab(code)
      if (where) setTab(where)
      toast.error(t(`admin.catalog.errors.${code}`, { defaultValue: t('admin.catalog.error') }))
    }
  }

  return (
    <>
      {back}
      {failed && <p className="mb-3 text-sm text-destructive">{t('admin.load_error')}</p>}
      <PageHeader title={product.name || '—'}>
        <Label className="gap-2">
          <Switch checked={active} disabled={busy} onCheckedChange={(is_active) => onChange({ is_active })} />
          {active ? t('admin.catalog.active') : t('admin.catalog.hidden')}
        </Label>
      </PageHeader>

      <Tabs value={tab} onValueChange={(value) => setTab(value as ProductTab)}>
        <TabsList className="mb-2">
          <TabsTrigger value="details">{t('admin.tabs.details')}</TabsTrigger>
          <TabsTrigger value="stock">{t('admin.catalog.stock')}</TabsTrigger>
          <TabsTrigger value="photos">{t('admin.catalog.photos')}</TabsTrigger>
          <TabsTrigger value="size">{t('admin.tabs.size')}</TabsTrigger>
        </TabsList>
        {/* Locked while saving, so edits made mid-save can't be lost. */}
        <fieldset disabled={busy} className="min-w-0">
          <TabsContent value="details">
            <DetailsTab product={product} drops={catalog.drops} onChange={onChange} />
          </TabsContent>
          <TabsContent value="stock">
            <StockTab product={product} onChange={onChange} />
          </TabsContent>
          <TabsContent value="photos">
            <PhotoSets
              images={product.images}
              sizes={product.variants.map((variant) => variant.size)}
              onChange={(images) => onChange({ images })}
            />
          </TabsContent>
          <TabsContent value="size">
            <SizeGuideTab product={product} onChange={onChange} />
          </TabsContent>
        </fieldset>
      </Tabs>

      <SaveBar
        dirty={Boolean(draft)}
        saving={busy}
        onSave={() => void save(product)}
        onDiscard={() => discardProduct(id)}
      />
    </>
  )
}
