import axe from 'axe-core'

/**
 * Runs axe-core (the accessibility engine behind Lighthouse and most a11y
 * browser tools) on the rendered page and returns readable violations.
 *
 * Disabled rules:
 *  - color-contrast: jsdom doesn't compute layout or styles, so axe can't
 *    measure contrast here (checked by hand: slate-500+ for text).
 */
export async function accessibilityViolations(root: Element = document.body): Promise<string[]> {
  const results = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } })

  return results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id}: ${violation.help} → ${node.target.join(' ')}`),
  )
}
