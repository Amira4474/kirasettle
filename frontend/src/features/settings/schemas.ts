import { z } from 'zod'

/** Same choices as the backend's ShopSetting::CURRENCIES. */
export const CURRENCIES = ['MYR', 'SGD', 'IDR', 'THB', 'PHP', 'VND', 'BND', 'USD', 'EUR', 'GBP', 'AUD', 'JPY', 'CNY', 'INR'] as const

export type Currency = (typeof CURRENCIES)[number]

/** Narrows a string (e.g. from the API) to one of our currencies. */
export function isCurrency(value: string): value is Currency {
  return (CURRENCIES as readonly string[]).includes(value)
}

export const settingsSchema = z.object({
  name: z.string().trim().min(1, 'Enter the shop name.').max(255),
  currency: z.enum(CURRENCIES),
  timezone: z.string().min(1, 'Choose a timezone.'),
  receipt_header: z.string().trim().max(255),
  receipt_footer: z.string().trim().max(500),
})

export type SettingsFormValues = z.infer<typeof settingsSchema>
