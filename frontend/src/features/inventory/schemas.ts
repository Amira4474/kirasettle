import { z } from 'zod'

const wholeNumber = z.string().trim().regex(/^[1-9]\d{0,6}$/, 'Enter a whole number of at least 1.')

export const stockInSchema = z.object({
  quantity: wholeNumber,
  note: z.string().trim().max(255),
})

/**
 * The user picks a direction and types a positive number; the API receives
 * one signed number. Fewer mistakes than asking people to type "-3".
 */
export const adjustmentSchema = z.object({
  direction: z.enum(['remove', 'add']),
  quantity: wholeNumber,
  reason: z.string().trim().min(1, 'Say why, e.g. "Damaged" or "Stock count".').max(255),
})

export type StockInFormValues = z.infer<typeof stockInSchema>
export type AdjustmentFormValues = z.infer<typeof adjustmentSchema>
