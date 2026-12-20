import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCatalog } from '../../components/admin/CatalogProvider'
import { LoadState, PageHeader } from '../../components/admin/shared'
import { CATEGORIES, priceLabel, totalStock } from '../../lib/admin-catalog'
import { mainImages } from '../../lib/product-images'
import { Badge } from '@/components/admin/ui/badge'
import { Input } from '@/components/admin/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/admin/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/admin/ui/table'

const ALL = 'all'
const NO_DROP = 'none'

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: [value: string, label: string][]
  onChange: (value: string) => void
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([key, text]) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default function ProductsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { catalog, products, productDrafts, failed, reload } = useCatalog()
  const [search, setSearch] = useState('')
  const [drop, setDrop] = useState(ALL)
  const [category, setCategory] = useState(ALL)
  const [status, setStatus] = useState(ALL)

  useEffect(() => {
    void reload()
  }, [reload])

  if (!catalog) return <LoadState failed={failed} onRetry={() => void reload()} />

  const dropNames = new Map(catalog.drops.map((item) => [item.id, item.name]))
  const categoryLabel = (value: string) =>
    (CATEGORIES as readonly string[]).includes(value) ? t(`products.filter.${value}`) : value
  const query = search.trim().toLowerCase()
  const rows = products.filter(
    (product) =>
      (!query || `${product.name} ${product.name_th ?? ''}`.toLowerCase().includes(query)) &&
      (drop === ALL || (product.drop_id ?? NO_DROP) === drop) &&
      (category === ALL || (product.category || 'accessories') === category) &&
      (status === ALL || (status === 'active') === (product.is_active !== false)),
  )
  const categories = Array.from(new Set(products.map((product) => product.category || 'accessories')))

  return (
    <>
      <PageHeader title={t('admin.products')} note={t('admin.catalog.note')} />
      {failed && <p className="mb-3 text-sm text-destructive">{t('admin.load_error')}</p>}
      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          className="w-full sm:w-64"
          type="search"
          value={search}
          aria-label={t('admin.search')}
          placeholder={t('admin.search')}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Filter
          label={t('admin.catalog.drop')}
          value={drop}
          onChange={setDrop}
          options={[
            [ALL, t('admin.all')],
            ...catalog.drops.map((item): [string, string] => [item.id, item.name]),
            [NO_DROP, t('admin.catalog.no_drop')],
          ]}
        />
        <Filter
          label={t('admin.catalog.category')}
          value={category}
          onChange={setCategory}
          options={[
            [ALL, t('admin.all')],
            ...categories.map((item): [string, string] => [item, categoryLabel(item)]),
          ]}
        />
        <Filter
          label={t('admin.status')}
          value={status}
          onChange={setStatus}
          options={[
            [ALL, t('admin.all')],
            ['active', t('admin.catalog.active')],
            ['hidden', t('admin.catalog.hidden')],
          ]}
        />
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {products.length === 0 ? t('admin.catalog.empty') : t('admin.no_match')}
        </p>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16" />
                <TableHead>{t('admin.catalog.name')}</TableHead>
                <TableHead>{t('admin.catalog.drop')}</TableHead>
                <TableHead>{t('admin.catalog.price')}</TableHead>
                <TableHead>{t('admin.catalog.stock')}</TableHead>
                <TableHead>{t('admin.status')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((product) => {
                const image = mainImages(product.images)[0]
                const stock = totalStock(product)
                const to = `/admin/products/${product.id}`
                return (
                  <TableRow key={product.id} className="cursor-pointer" onClick={() => navigate(to)}>
                    <TableCell>
                      {image ? (
                        <img src={image.url} alt="" className="h-14 w-11 rounded-sm object-cover" />
                      ) : (
                        <span className="block h-14 w-11 rounded-sm bg-muted" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link to={to} className="hover:underline" onClick={(event) => event.stopPropagation()}>
                        {product.name}
                      </Link>
                      {productDrafts[product.id] && (
                        <Badge variant="outline" className="ml-2">
                          {t('admin.unsaved_badge')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{dropNames.get(product.drop_id ?? '') ?? '—'}</TableCell>
                    <TableCell>{priceLabel(product.price)}</TableCell>
                    <TableCell>
                      {stock === 0 ? <Badge variant="destructive">0</Badge> : stock}
                    </TableCell>
                    <TableCell>
                      <Badge variant={product.is_active !== false ? 'default' : 'secondary'}>
                        {product.is_active !== false ? t('admin.catalog.active') : t('admin.catalog.hidden')}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  )
}
