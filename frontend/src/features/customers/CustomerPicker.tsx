import { useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { toApiError } from '../../lib/http'
import { useCustomersQuery, useSaveCustomer } from './queries'

export interface PickedCustomer {
  id: number
  name: string
}

interface CustomerPickerProps {
  value: PickedCustomer | null
  onChange: (customer: PickedCustomer | null) => void
}

/**
 * Optional customer for a sale: search existing customers, or add a new one
 * on the spot (name + phone) without leaving the till.
 */
export function CustomerPicker({ value, onChange }: CustomerPickerProps) {
  const [search, setSearch] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const debouncedSearch = useDebouncedValue(search.trim())
  // `enabled`: only ask the API once something has been typed.
  const results = useCustomersQuery({ search: debouncedSearch, page: 1, perPage: 5 }, { enabled: debouncedSearch.length > 0 })

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
        <span>
          Customer: <span className="font-medium text-slate-900">{value.name}</span>
        </span>
        <button type="button" onClick={() => onChange(null)} aria-label="Remove customer" className="rounded p-1 text-slate-400 hover:text-slate-700">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    )
  }

  if (isAdding) {
    return <QuickAddCustomer initialName={search} onCancel={() => setIsAdding(false)} onAdded={(customer) => { setIsAdding(false); onChange(customer) }} />
  }

  return (
    <div>
      <Input label="Customer (optional)" type="search" placeholder="Name, phone or email" value={search} onChange={(e) => setSearch(e.target.value)} />
      {debouncedSearch && (
        <ul aria-label="Matching customers" className="mt-1 divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
          {results.data?.data.map((customer) => (
            <li key={customer.id}>
              <button type="button" onClick={() => onChange({ id: customer.id, name: customer.name })} className="w-full px-3 py-2 text-left hover:bg-slate-50">
                <span className="font-medium text-slate-900">{customer.name}</span>
                {customer.phone && <span className="ml-2 text-xs text-slate-500">{customer.phone}</span>}
              </button>
            </li>
          ))}
          {results.data?.data.length === 0 && <li className="px-3 py-2 text-slate-500">No customer found.</li>}
          <li>
            <button type="button" onClick={() => setIsAdding(true)} className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-brand-700 hover:bg-brand-50">
              <UserPlus className="size-4" aria-hidden="true" /> Add new customer
            </button>
          </li>
        </ul>
      )}
    </div>
  )
}

function QuickAddCustomer({ initialName, onAdded, onCancel }: { initialName: string; onAdded: (c: PickedCustomer) => void; onCancel: () => void }) {
  // Typed digits are more likely a phone number than a name.
  const looksLikePhone = /^[0-9+()\s-]+$/.test(initialName)
  const [name, setName] = useState(looksLikePhone ? '' : initialName)
  const [phone, setPhone] = useState(looksLikePhone ? initialName : '')
  const save = useSaveCustomer()

  function add() {
    save.mutate({ values: { name, phone, email: '', notes: '' } }, { onSuccess: (customer) => onAdded({ id: customer.id, name: customer.name }) })
  }

  const fieldErrors = save.error ? toApiError(save.error).fieldErrors : undefined

  // Not a <form>: this sits inside the payment form, and forms can't be nested.
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-medium text-slate-900">New customer</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} error={fieldErrors?.name?.[0]} autoFocus />
        <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} error={fieldErrors?.phone?.[0]} />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={add} disabled={name.trim() === ''} isLoading={save.isPending}>
          Add customer
        </Button>
      </div>
    </div>
  )
}
