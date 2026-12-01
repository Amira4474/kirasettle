import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Ban, Printer } from 'lucide-react'
import { PageHeader } from '../../components/shared/PageHeader'
import { QueryState } from '../../components/shared/QueryState'
import { useToast } from '../../components/shared/toast/toastContext'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { toApiError } from '../../lib/http'
import { useCurrentUser } from '../auth/authContext'
import { useSaleQuery, useVoidSale } from './queries'
import { Receipt } from './Receipt'
import type { Sale } from './types'

/** /sales/:saleId: the receipt, Print, and (admins, completed sales) Void. */
export function SaleDetailPage() {
  const { saleId = '' } = useParams()
  const saleQuery = useSaleQuery(saleId)
  const isAdmin = useCurrentUser().role === 'admin'
  const [isVoiding, setIsVoiding] = useState(false)
  const sale = saleQuery.data

  return (
    <>
      <Link to="/sales" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="size-4" aria-hidden="true" /> All sales
      </Link>
      <QueryState isPending={saleQuery.isPending} error={saleQuery.error} onRetry={() => saleQuery.refetch()}>
        {sale && (
          <>
            <PageHeader
              title={`Receipt ${sale.receipt_no}`}
              actions={
                <>
                  <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>
                  {isAdmin && sale.status === 'completed' && (
                    <Button variant="danger" icon={Ban} onClick={() => setIsVoiding(true)}>Void sale</Button>
                  )}
                </>
              }
            />
            <div className="max-w-md">
              <Receipt sale={sale} />
            </div>
            {isVoiding && <VoidSaleDialog sale={sale} onClose={() => setIsVoiding(false)} />}
          </>
        )}
      </QueryState>
    </>
  )
}

function VoidSaleDialog({ sale, onClose }: { sale: Sale; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const voidSale = useVoidSale()
  const { showToast } = useToast()
  const error = voidSale.error ? toApiError(voidSale.error) : undefined

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Void ${sale.receipt_no}?`}
      description="The sale stays on record, marked as voided, and every item goes back into stock."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={voidSale.isPending}>Cancel</Button>
          <Button
            variant="danger"
            disabled={reason.trim() === ''}
            isLoading={voidSale.isPending}
            onClick={() => voidSale.mutate({ id: sale.id, reason: reason.trim() }, { onSuccess: () => { showToast(`${sale.receipt_no} voided. Stock returned.`); onClose() } })}
          >
            Void sale
          </Button>
        </>
      }
    >
      <Input label="Reason" placeholder="e.g. Customer changed their mind" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} error={error?.fieldErrors?.reason?.[0] ?? (error && !error.fieldErrors ? error.message : undefined)} />
    </Dialog>
  )
}
