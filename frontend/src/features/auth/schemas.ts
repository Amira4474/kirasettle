import { z } from 'zod'

/**
 * Login form rules, checked in the browser before anything is sent.
 *
 * This is only for quick feedback (empty field, typo in the email). The
 * server validates again and is the authority: it decides whether the
 * credentials are right.
 */
export const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

/**
 * z.infer derives the TypeScript type from the schema:
 *   { email: string; password: string }
 * One source of truth: change the schema and the type follows.
 */
export type LoginFormValues = z.infer<typeof loginSchema>
