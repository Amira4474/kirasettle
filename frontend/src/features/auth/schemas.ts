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

/** Changing your own password. Same rules as the server: 8+ characters, letters and numbers. */
export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Enter your current password.'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .regex(/[a-zA-Z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    password_confirmation: z.string().min(1, 'Type the new password again.'),
  })
  .refine((values) => values.password === values.password_confirmation, {
    message: 'The two new passwords do not match.',
    path: ['password_confirmation'],
  })
  .refine((values) => values.password !== values.current_password, {
    message: 'Choose a password different from your current one.',
    path: ['password'],
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
