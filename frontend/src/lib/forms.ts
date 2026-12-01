import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ApiError } from './http'

/**
 * Shows a Laravel error response on a React Hook Form form.
 *
 * Laravel returns validation problems as `errors: { email: ["…"] }`. For every
 * field we know about, the first message is attached to that input. Anything
 * else (server down, unexpected error) goes to the form-level "root.server"
 * error, which the form shows above its button.
 *
 * Generic over T (the form's values type), so `fields` can only contain real
 * field names of that form: a typo like 'emial' is a compile error.
 */
export function applyServerErrors<T extends FieldValues>(
  apiError: ApiError,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): void {
  let matchedAField = false

  for (const field of fields) {
    const message = apiError.fieldErrors?.[field]?.[0]
    if (message) {
      setError(field, { type: 'server', message })
      matchedAField = true
    }
  }

  if (!matchedAField) {
    setError('root.server', { type: 'server', message: apiError.message })
  }
}
