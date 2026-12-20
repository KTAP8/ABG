import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CatalogProduct, CatalogVariant } from '../../../lib/api'
import { totalStock } from '../../../lib/admin-catalog'
import { Confirm, NumberInput } from '../shared'
import { Button } from '@/components/admin/ui/button'
import { Card, CardContent } from '@/components/admin/ui/card'
import { Input } from '@/components/admin/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/admin/ui/table'

export function StockTab({
  product,
  onChange,
}: {
  product: CatalogProduct
  onChange: (patch: Partial<CatalogProduct>) => void
}) {
  const { t } = useTranslation()
  const { variants } = product

  const patch = (index: number, next: Partial<CatalogVariant>) =>
    onChange({ variants: variants.map((row, i) => (i === index ? { ...row, ...next } : row)) })
  const remove = (index: number) => onChange({ variants: variants.filter((_, i) => i !== index) })

  return (
    <Card>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('product.size')}</TableHead>
              <TableHead>{t('admin.catalog.variant_color')}</TableHead>
              <TableHead>{t('admin.catalog.stock')}</TableHead>
              <TableHead>{t('admin.catalog.variant_sku')}</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.map((variant, index) => {
              const trash = (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={variants.length <= 1}
                  aria-label={t('admin.catalog.remove_variant')}
                  onClick={variant.id ? undefined : () => remove(index)}
                >
                  <Trash2 />
                </Button>
              )
              return (
                <TableRow key={variant.id ?? `new-${index}`}>
                  <TableCell>
                    <Input
                      className="min-w-20"
                      aria-label={t('product.size')}
                      aria-invalid={!variant.size.trim()}
                      value={variant.size}
                      onChange={(event) => patch(index, { size: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-24"
                      aria-label={t('admin.catalog.variant_color')}
                      value={variant.color ?? ''}
                      onChange={(event) => patch(index, { color: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <NumberInput
                      className="w-24"
                      aria-label={t('admin.catalog.stock')}
                      value={variant.stock ?? 0}
                      onChange={(stock) => patch(index, { stock })}
                    />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{variant.sku ?? '—'}</TableCell>
                  <TableCell>
                    {variant.id ? (
                      <Confirm
                        title={t('admin.variant_remove_confirm', { size: variant.size })}
                        action={t('admin.catalog.remove_variant')}
                        onConfirm={() => remove(index)}
                      >
                        {trash}
                      </Confirm>
                    ) : (
                      trash
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between gap-4">
          <Button
            variant="outline"
            onClick={() => onChange({ variants: [...variants, { size: '', color: null, stock: 0 }] })}
          >
            <Plus />
            {t('admin.catalog.add_variant')}
          </Button>
          <p className="text-sm text-muted-foreground">
            {t('admin.total_stock', { total: totalStock(product) })}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
