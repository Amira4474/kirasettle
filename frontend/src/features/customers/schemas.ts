import { z } from 'zod'

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Enter the customer's name.").max(150),
  phone: z.string().trim().max(30).regex(/^[0-9+()\s-]*$/, 'Use digits, spaces and + ( ) - only.'),
  email: z.union([z.literal(''), z.email('Enter a valid email address.')]),
  notes: z.string().trim().max(500),
})

export type CustomerFormValues = z.infer<typeof customerSchema>
