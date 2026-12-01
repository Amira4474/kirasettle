import { z } from 'zod'

export const userSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(255),
  email: z.email('Enter a valid email address.'),
  role: z.enum(['admin', 'cashier']),
  is_active: z.boolean(),
})

export type UserFormValues = z.infer<typeof userSchema>
