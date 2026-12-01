import { z } from 'zod'
import { MONEY_PATTERN } from '../../lib/money'

/*
 * Form values are what the inputs hold: strings (and a boolean for the
 * checkbox). products.api.ts converts them to the API's shapes.
 */
export const productSchema = z.object({
  name: z.string().trim().min(1, 'Enter the product name.').max(150),
  sku: z
    .string()
    .trim()
    .min(1, 'Enter a SKU.')
    .max(64)
    .regex(/^[A-Za-z0-9._-]+$/, 'Use letters, numbers, dots, dashes and underscores only.'),
  barcode: z.string().trim().max(64).regex(/^[A-Za-z0-9-]*$/, 'Use letters, numbers and dashes only.'),
  category_id: z.string().min(1, 'Choose a category.'),
  price: z.string().trim().regex(MONEY_PATTERN, 'Enter an amount like 12.50.'),
  // Optional: empty, or an amount.
  cost: z
    .string()
    .trim()
    .refine((value) => value === '' || MONEY_PATTERN.test(value), 'Enter an amount like 7.20, or leave empty.'),
  reorder_level: z.string().trim().regex(/^\d{1,7}$/, 'Enter a whole number, e.g. 10.'),
  description: z.string().trim().max(1000),
  is_active: z.boolean(),
})

export type ProductFormValues = z.infer<typeof productSchema>
