import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CatalogProduct, CatalogSizeChartRow } from '../../../lib/api'
import { Field } from '../shared'
import { MoveButtons, SortableList, arrayMove, useSortableRow } from '../sortable'
import { Button } from '@/components/admin/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui/card'
import { Input } from '@/components/admin/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/admin/ui/table'
import { Textarea } from '@/components/admin/ui/textarea'

const COLUMNS = [
  ['size', 'chart_size'],
  ['bust', 'chart_bust'],
  ['length', 'chart_length'],
  ['sleeve_length', 'chart_sleeve'],
  ['shoulder', 'chart_shoulder'],
] as const

const rowId = (row: CatalogSizeChartRow, index: number) => row.id ?? `new-${index}`

function ChartRow({
  id,
  row,
  index,
  count,
  onPatch,
  onMove,
  onRemove,
}: {
  id: string
  row: CatalogSizeChartRow
  index: number
  count: number
  onPatch: (patch: Partial<CatalogSizeChartRow>) => void
  onMove: (from: number, to: number) => void
  onRemove: () => void
}) {
  const { t } = useTranslation()
  const { setNodeRef, style, handle } = useSortableRow(id)
  return (
    <TableRow ref={setNodeRef} style={style} className="bg-background">
      <TableCell>{handle}</TableCell>
      {COLUMNS.map(([key, label]) => (
        <TableCell key={key}>
          <Input
            className="min-w-16"
            aria-label={t(`admin.catalog.${label}`)}
            value={row[key] ?? ''}
            onChange={(event) => onPatch({ [key]: event.target.value })}
          />
        </TableCell>
      ))}
      <TableCell>
        <div className="flex">
          <MoveButtons index={index} count={count} onMove={onMove} />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('admin.catalog.remove_chart_row')}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}

export function SizeGuideTab({
  product,
  onChange,
}: {
  product: CatalogProduct
  onChange: (patch: Partial<CatalogProduct>) => void
}) {
  const { t } = useTranslation()
  const chart = product.size_chart
  const blank = (size: string): CatalogSizeChartRow => ({
    size,
    bust: null,
    length: null,
    sleeve_length: null,
    shoulder: null,
  })
  const move = (from: number, to: number) => onChange({ size_chart: arrayMove(chart, from, to) })

  const inChart = new Set(chart.map((row) => row.size.trim().toUpperCase()))
  const missing = Array.from(new Set(product.variants.map((row) => row.size.trim()).filter(Boolean))).filter(
    (size) => !inChart.has(size.toUpperCase()),
  )

  return (
    <div className="space-y-4">
      <Card>
        <CardContent>
          <Field label={t('admin.catalog.size_guide')}>
            <Textarea
              rows={5}
              value={product.size_guide ?? ''}
              onChange={(event) => onChange({ size_guide: event.target.value })}
            />
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.catalog.size_chart')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {chart.length > 0 && (
            <SortableList ids={chart.map(rowId)} onMove={move}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10" />
                    {COLUMNS.map(([key, label]) => (
                      <TableHead key={key}>{t(`admin.catalog.${label}`)}</TableHead>
                    ))}
                    <TableHead className="w-28" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {chart.map((row, index) => (
                    <ChartRow
                      key={rowId(row, index)}
                      id={rowId(row, index)}
                      row={row}
                      index={index}
                      count={chart.length}
                      onPatch={(patch) =>
                        onChange({
                          size_chart: chart.map((item, i) => (i === index ? { ...item, ...patch } : item)),
                        })
                      }
                      onMove={move}
                      onRemove={() => onChange({ size_chart: chart.filter((_, i) => i !== index) })}
                    />
                  ))}
                </TableBody>
              </Table>
            </SortableList>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => onChange({ size_chart: [...chart, blank('')] })}>
              <Plus />
              {t('admin.catalog.add_chart_row')}
            </Button>
            {missing.length > 0 && (
              <Button variant="ghost" onClick={() => onChange({ size_chart: [...chart, ...missing.map(blank)] })}>
                {t('admin.catalog.add_chart_from_sizes')}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      {product.specs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t('admin.catalog.specs')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {product.specs.map((spec) => (
                <li key={spec.id}>
                  {spec.label}: {spec.value}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
