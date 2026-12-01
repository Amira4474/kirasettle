import type { NavSection } from './types'

/**
 * The sidebar a given role should see: drops links the role may not open,
 * then drops sections that became empty.
 *
 * A pure function (no React), so it is trivial to test. It never mutates
 * the input: map/filter build new arrays.
 */
export function filterNavigation(sections: readonly NavSection[], role: string): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.roles || item.roles.includes(role)),
    }))
    .filter((section) => section.items.length > 0)
}
