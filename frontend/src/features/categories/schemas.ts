import { z } from 'zod'

/** Same limits as the backend's CategoryRequest (name ≤ 100, description ≤ 500). */
export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a category name.').max(100, 'Use at most 100 characters.'),
  description: z.string().trim().max(500, 'Use at most 500 characters.'),
})

export type CategoryFormValues = z.infer<typeof categorySchema>
