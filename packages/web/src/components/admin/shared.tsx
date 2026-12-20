import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/admin/ui/button'
import { Input } from '@/components/admin/ui/input'
import { Label } from '@/components/admin/ui/label'
import { Skeleton } from '@/components/admin/ui/skeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/admin/ui/alert-dialog'

export function PageHeader({
  title,
  note,
  children,
}: {
  title: React.ReactNode
  note?: string
  children?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </div>
  )
}

export function Field({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <Label className={`flex flex-col items-stretch gap-2 select-text ${className ?? ''}`}>
      <span>{label}</span>
      {children}
    </Label>
  )
}

/** Loading placeholder, or the load error with a retry. */
export function LoadState({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { t } = useTranslation()
  if (failed) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-destructive">{t('admin.load_error')}</p>
        <Button variant="outline" onClick={onRetry}>
          {t('admin.retry')}
        </Button>
      </div>
    )
  }
  return (
    <div className="space-y-3" aria-label={t('admin.catalog.loading')}>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

/**
 * A whole-number input that can be emptied while typing. Empty or invalid text is
 * reported as NaN, which is caught when saving.
 */
export function NumberInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  value: number
  onChange: (value: number) => void
}) {
  const parse = (text: string) => (text.trim() ? Number(text) : Number.NaN)
  const format = (number: number) => (Number.isNaN(number) ? '' : String(number))
  const [text, setText] = useState(() => format(value))

  // Follow outside changes, such as Discard.
  useEffect(() => {
    setText((current) => (Object.is(parse(current), value) ? current : format(value)))
  }, [value])

  return (
    <Input
      {...props}
      inputMode="numeric"
      value={text}
      aria-invalid={!Number.isInteger(value) || value < 0}
      onChange={(event) => {
        if (!/^\d*$/.test(event.target.value)) return
        setText(event.target.value)
        onChange(parse(event.target.value))
      }}
    />
  )
}

export function Confirm({
  title,
  action,
  onConfirm,
  children,
}: {
  title: string
  action: string
  onConfirm: () => void
  /** The button that opens the dialog. */
  children: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{t('admin.confirm_note')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('admin.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function SaveBar({
  dirty,
  saving,
  onSave,
  onDiscard,
  className,
}: {
  dirty: boolean
  saving: boolean
  onSave: () => void
  onDiscard: () => void
  className?: string
}) {
  const { t } = useTranslation()
  // A page-level bar is pushed to the bottom of the window and stays there.
  const page = 'sticky bottom-0 z-10 -mx-4 border-t bg-background px-4 py-3 md:-mx-8 md:px-8'
  const bar = (
    <div className={`flex items-center justify-end gap-3 ${className ?? page}`}>
      <p className="mr-auto text-sm text-muted-foreground" role="status">
        {dirty ? t('admin.unsaved') : t('admin.no_changes')}
      </p>
      <Confirm title={t('admin.discard_confirm')} action={t('admin.discard')} onConfirm={onDiscard}>
        <Button variant="ghost" disabled={!dirty || saving}>
          {t('admin.discard')}
        </Button>
      </Confirm>
      <Button disabled={!dirty || saving} onClick={onSave}>
        {saving ? t('admin.catalog.saving') : t('admin.catalog.save')}
      </Button>
    </div>
  )
  if (className) return bar
  return (
    <>
      <div className="min-h-8 flex-1" />
      {bar}
    </>
  )
}
