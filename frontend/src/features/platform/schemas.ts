import { z } from 'zod'
import { isValidTenantSlug } from '../../app/appContext'

/**
 * New shop form. The same id rules as the backend (App\Rules\TenantId) for
 * quick feedback; the server re-checks everything, including uniqueness.
 */
export const createTenantSchema = z.object({
  id: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidTenantSlug, 'Use 1–50 lowercase letters, numbers or hyphens (not at the start or end), e.g. "acme-mart".'),
  name: z.string().trim().min(1, 'Enter the shop name.').max(255),
  admin_name: z.string().trim().min(1, "Enter the admin's name.").max(255),
  admin_email: z.email('Enter a valid email address.'),
})

export type CreateTenantFormValues = z.infer<typeof createTenantSchema>
