import { http } from '../../lib/http'
import type { Paginated, ResourceResponse } from '../../types/api'
import type { CustomerFormValues } from './schemas'
import type { Customer } from './types'

export interface CustomerListParams {
  search: string
  page: number
  perPage?: number
}

export async function fetchCustomers({ search, page, perPage }: CustomerListParams): Promise<Paginated<Customer>> {
  const response = await http.get<Paginated<Customer>>('/customers', { params: { page, search: search || undefined, per_page: perPage } })
  return response.data
}

/** Empty optional fields → null (the API stores "no phone" as NULL, not ""). */
function toPayload(values: CustomerFormValues) {
  return { name: values.name, phone: values.phone || null, email: values.email || null, notes: values.notes || null }
}

export async function createCustomer(values: CustomerFormValues): Promise<Customer> {
  const response = await http.post<ResourceResponse<Customer>>('/customers', toPayload(values))
  return response.data.data
}

export async function updateCustomer(id: number, values: CustomerFormValues): Promise<Customer> {
  const response = await http.put<ResourceResponse<Customer>>(`/customers/${id}`, toPayload(values))
  return response.data.data
}

export async function deleteCustomer(id: number): Promise<void> {
  await http.delete(`/customers/${id}`)
}
