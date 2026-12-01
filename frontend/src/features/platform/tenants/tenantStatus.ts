import type { BadgeTone } from '../../../components/ui/Badge'
import type { SelectOption } from '../../../components/ui/Select'
import type { TenantStatus } from '../types'

export const tenantStatusTone: Record<TenantStatus, BadgeTone> = {
  active: 'success',
  suspended: 'warning',
  provisioning: 'neutral',
  failed: 'danger',
}

export const tenantStatusLabel: Record<TenantStatus, string> = {
  active: 'Active',
  suspended: 'Suspended',
  provisioning: 'Provisioning',
  failed: 'Failed',
}

/** Narrows any string (e.g. from the URL) to a TenantStatus. A *type predicate*. */
export function isTenantStatus(value: string): value is TenantStatus {
  return value in tenantStatusLabel
}

export const tenantStatusOptions: SelectOption[] = [
  { value: '', label: 'All statuses' },
  ...Object.entries(tenantStatusLabel).map(([value, label]) => ({ value, label })),
]
