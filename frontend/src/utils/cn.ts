/**
 * Joins CSS class names, skipping falsy values, so conditional classes read cleanly:
 *
 *   cn('px-4', isActive && 'bg-brand-50', className)
 *
 * `false`, `null`, `undefined` and '' are dropped by filter(Boolean).
 *
 * Limitation: it does not resolve conflicting Tailwind classes (e.g. 'px-2' and
 * 'px-4' together). Callers should pass layout classes (margin, width) through
 * `className`, not overrides of a component's own styling.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
