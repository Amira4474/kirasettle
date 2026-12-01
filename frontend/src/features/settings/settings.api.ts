import { http } from '../../lib/http'
import type { ResourceResponse } from '../../types/api'
import type { SettingsFormValues } from './schemas'
import type { ShopSettings } from './types'

export async function fetchSettings(): Promise<ShopSettings> {
  const response = await http.get<ResourceResponse<ShopSettings>>('/settings')
  return response.data.data
}

export async function updateSettings(values: SettingsFormValues): Promise<ShopSettings> {
  const response = await http.put<ResourceResponse<ShopSettings>>('/settings', {
    ...values,
    receipt_header: values.receipt_header || null,
    receipt_footer: values.receipt_footer || null,
  })
  return response.data.data
}
