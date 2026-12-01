import { Badge } from '../../../components/ui/Badge'
import type { TenantStatus } from '../types'
import { tenantStatusLabel, tenantStatusTone } from './tenantStatus'

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  return <Badge tone={tenantStatusTone[status]}>{tenantStatusLabel[status]}</Badge>
}
