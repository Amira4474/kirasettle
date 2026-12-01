import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { PageHeader } from '../../components/shared/PageHeader'
import { QueryState } from '../../components/shared/QueryState'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { formatMoney } from '../../lib/money'
import { useSettingsQuery, useUpdateSettings } from './queries'
import { CURRENCIES, isCurrency, settingsSchema, type SettingsFormValues } from './schemas'
import type { ShopSettings } from './types'

/** Every IANA timezone the browser knows, e.g. "Asia/Kuala_Lumpur". */
const timezones = Intl.supportedValuesOf('timeZone')

/** /settings (admins): shop name, currency, timezone and receipt texts. */
export function SettingsPage() {
  const settingsQuery = useSettingsQuery()

  return (
    <>
      <PageHeader title="Settings" description="How your shop appears on screen and on receipts." />
      <QueryState isPending={settingsQuery.isPending} error={settingsQuery.error} onRetry={() => settingsQuery.refetch()}>
        {/* Mounted only once loaded, so the form starts with the saved values. */}
        {settingsQuery.data && <SettingsForm settings={settingsQuery.data} />}
      </QueryState>
    </>
  )
}

function SettingsForm({ settings }: { settings: ShopSettings }) {
  const update = useUpdateSettings()
  const { showToast } = useToast()
  const { register, handleSubmit, setError, control, formState: { errors, isDirty } } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: settings.name,
      currency: isCurrency(settings.currency) ? settings.currency : 'MYR',
      timezone: settings.timezone,
      receipt_header: settings.receipt_header ?? '',
      receipt_footer: settings.receipt_footer ?? '',
    },
  })
  const currency = useWatch({ control, name: 'currency' })

  async function onSubmit(values: SettingsFormValues) {
    try {
      await update.mutateAsync(values)
      showToast('Settings saved.')
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['name', 'currency', 'timezone', 'receipt_header', 'receipt_footer'])
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-2xl space-y-6">
      <Card title="Shop">
        <div className="space-y-4">
          <Input label="Shop name" hint="Shown in the app and at the top of receipts." error={errors.name?.message} {...register('name')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Currency"
              options={CURRENCIES.map((code) => ({ value: code, label: code }))}
              error={errors.currency?.message}
              {...register('currency')}
            />
            <Select label="Timezone" options={timezones.map((tz) => ({ value: tz, label: tz }))} error={errors.timezone?.message} {...register('timezone')} />
          </div>
          <p className="text-xs text-slate-500">
            Example: {formatMoney('1234.50', currency)}. The timezone decides which day a sale belongs to (receipt numbers, date filters).
          </p>
        </div>
      </Card>

      <Card title="Receipt" description="Optional lines printed on every receipt.">
        <div className="space-y-4">
          <Textarea label="Header" rows={2} hint="E.g. address and phone number." error={errors.receipt_header?.message} {...register('receipt_header')} />
          <Textarea label="Footer" rows={2} hint={'E.g. "Thank you! Goods sold are not returnable."'} error={errors.receipt_footer?.message} {...register('receipt_footer')} />
        </div>
      </Card>

      {errors.root?.server && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors.root.server.message}</p>}
      <Button type="submit" isLoading={update.isPending} disabled={!isDirty}>Save settings</Button>
    </form>
  )
}
