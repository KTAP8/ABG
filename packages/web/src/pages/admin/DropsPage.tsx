import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCatalog } from '../../components/admin/CatalogProvider'
import { Field, LoadState, PageHeader, SaveBar } from '../../components/admin/shared'
import { toLocalInput } from '../../lib/admin-catalog'
import type { CatalogDrop } from '../../lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/admin/ui/card'
import { Input } from '@/components/admin/ui/input'
import { Label } from '@/components/admin/ui/label'
import { Switch } from '@/components/admin/ui/switch'
import { Textarea } from '@/components/admin/ui/textarea'

function DropCard({ saved }: { saved: CatalogDrop }) {
  const { t } = useTranslation()
  const { dropDrafts, updateDrop, discardDrop, saveDrop, saving } = useCatalog()
  const draft = dropDrafts[saved.id]
  const drop = draft ?? saved
  const active = Boolean(drop.is_active)
  const busy = Boolean(saving[saved.id])
  const change = (patch: Partial<CatalogDrop>) => updateDrop(saved.id, patch)

  async function save() {
    if (!drop.name.trim()) {
      toast.error(t('admin.errors.name_required'))
      return
    }
    try {
      await saveDrop(saved.id)
      toast.success(t('admin.catalog.saved'))
    } catch (err) {
      console.error('Failed to save drop', err)
      toast.error(t('admin.catalog.error'))
    }
  }

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-4">
        <CardTitle>{saved.name}</CardTitle>
        <Label className="gap-2">
          <Switch checked={active} disabled={busy} onCheckedChange={(is_active) => change({ is_active })} />
          {active ? t('admin.catalog.active') : t('admin.catalog.hidden')}
        </Label>
      </CardHeader>
      <CardContent>
        <fieldset disabled={busy} className="grid min-w-0 gap-4 md:grid-cols-2">
          <Field label={t('admin.catalog.name')}>
            <Input
              value={drop.name}
              aria-invalid={!drop.name.trim()}
              onChange={(event) => change({ name: event.target.value })}
            />
          </Field>
          <Field label={t('admin.catalog.name_th')}>
            <Input value={drop.name_th ?? ''} onChange={(event) => change({ name_th: event.target.value })} />
          </Field>
          <Field label={t('admin.catalog.description')}>
            <Textarea
              rows={3}
              value={drop.description ?? ''}
              onChange={(event) => change({ description: event.target.value })}
            />
          </Field>
          <Field label={t('admin.catalog.description_th')}>
            <Textarea
              rows={3}
              value={drop.description_th ?? ''}
              onChange={(event) => change({ description_th: event.target.value })}
            />
          </Field>
          <Field label={t('admin.catalog.drop_at')}>
            <Input
              type="datetime-local"
              value={toLocalInput(drop.drop_at)}
              onChange={(event) => {
                const next = new Date(event.target.value)
                if (!Number.isNaN(next.getTime())) change({ drop_at: next.toISOString() })
              }}
            />
          </Field>
        </fieldset>
        <SaveBar
          className="mt-4"
          dirty={Boolean(draft)}
          saving={busy}
          onSave={() => void save()}
          onDiscard={() => discardDrop(saved.id)}
        />
      </CardContent>
    </Card>
  )
}

export default function DropsPage() {
  const { t } = useTranslation()
  const { catalog, failed, reload } = useCatalog()

  useEffect(() => {
    void reload()
  }, [reload])

  if (!catalog) return <LoadState failed={failed} onRetry={() => void reload()} />

  return (
    <>
      <PageHeader title={t('admin.drops')} />
      {catalog.drops.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('admin.catalog.empty')}</p>
      ) : (
        <div className="space-y-4">
          {catalog.drops.map((drop) => (
            <DropCard key={drop.id} saved={drop} />
          ))}
        </div>
      )}
    </>
  )
}
