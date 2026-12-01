/** GET/PUT /api/v1/settings (backend SettingsResource). */
export interface ShopSettings {
  name: string
  currency: string
  timezone: string
  receipt_header: string | null
  receipt_footer: string | null
}
