import { useTranslation } from 'react-i18next'
import type { CatalogDrop, CatalogProduct } from '../../../lib/api'
import { CATEGORIES, GENDERS } from '../../../lib/admin-catalog'
import { Field, NumberInput } from '../shared'
import { Card, CardContent } from '@/components/admin/ui/card'
import { Input } from '@/components/admin/ui/input'
import { Textarea } from '@/components/admin/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/admin/ui/select'

const NO_DROP = 'none'

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Field label={label}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function DetailsTab({
  product,
  drops,
  onChange,
}: {
  product: CatalogProduct
  drops: CatalogDrop[]
  onChange: (patch: Partial<CatalogProduct>) => void
}) {
  const { t } = useTranslation()
  const category = product.category || 'accessories'
  const gender = product.gender || 'unisex'
  // Keep a value the list doesn't know, so opening the page never changes it.
  const options = (value: string, known: readonly string[]) =>
    Array.from(new Set([value, ...known])).map((item) => ({
      value: item,
      label: known.includes(item) ? t(`products.filter.${item}`) : item,
    }))

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label={t('admin.catalog.name')}>
            <Input
              value={product.name}
              aria-invalid={!product.name.trim()}
              onChange={(event) => onChange({ name: event.target.value })}
            />
          </Field>
          <Field label={t('admin.catalog.name_th')}>
            <Input value={product.name_th ?? ''} onChange={(event) => onChange({ name_th: event.target.value })} />
          </Field>
          <Field label={t('admin.catalog.description')}>
            <Textarea
              rows={5}
              value={product.description ?? ''}
              onChange={(event) => onChange({ description: event.target.value })}
            />
          </Field>
          <Field label={t('admin.catalog.description_th')}>
            <Textarea
              rows={5}
              value={product.description_th ?? ''}
              onChange={(event) => onChange({ description_th: event.target.value })}
            />
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label={t('admin.catalog.price')}>
            <NumberInput value={product.price} onChange={(price) => onChange({ price })} />
          </Field>
          <Choice
            label={t('admin.catalog.drop')}
            value={product.drop_id ?? NO_DROP}
            options={[
              { value: NO_DROP, label: t('admin.catalog.no_drop') },
              ...drops.map((drop) => ({ value: drop.id, label: drop.name })),
            ]}
            onChange={(value) => onChange({ drop_id: value === NO_DROP ? null : value })}
          />
          <Choice
            label={t('admin.catalog.category')}
            value={category}
            options={options(category, CATEGORIES)}
            onChange={(value) => onChange({ category: value })}
          />
          <Choice
            label={t('admin.catalog.gender')}
            value={gender}
            options={options(gender, GENDERS)}
            onChange={(value) => onChange({ gender: value })}
          />
        </CardContent>
      </Card>
    </div>
  )
}
