/**
 * Exhaustiveness check for discriminated unions.
 *
 * Put it in the `default` branch of a switch. If every variant is handled,
 * the value's type has been narrowed to `never` and this compiles. If someone
 * later adds a variant and forgets to handle it, TypeScript reports an error
 * here at compile time instead of the app silently doing nothing at runtime.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${JSON.stringify(value)}`)
}
