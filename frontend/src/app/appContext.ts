/**
 * Which part of KiraSettle the browser is on, decided from the hostname.
 *
 *   localhost                 → landing   (marketing / "find your shop")
 *   admin.localhost           → platform  (central console for Platform Admins)
 *   {tenant}.localhost        → tenant    (a shop's POS & back office)
 *   anything else             → unknown
 *
 * A *discriminated union*: every variant has a `kind` with a different literal
 * value. Checking `kind` tells TypeScript which other fields exist, e.g. only
 * the tenant variant has `tenantSlug`.
 *
 * The backend makes the authoritative decision (Milestone 3): an unknown or
 * suspended tenant gets an error from the API. The frontend only uses this to
 * pick which screens to show.
 */
export type AppContext =
  | { kind: 'landing' }
  | { kind: 'platform' }
  | { kind: 'tenant'; tenantSlug: string }
  | { kind: 'unknown'; hostname: string }

export const PLATFORM_SUBDOMAIN = 'admin'

/** Subdomains a tenant may never use. Keep in sync with backend/app/Rules/TenantId.php. */
const RESERVED_SUBDOMAINS = new Set([PLATFORM_SUBDOMAIN, 'www', 'api', 'app', 'mail', 'static'])

/**
 * Valid tenant subdomain: lowercase letters, digits and hyphens, 1–50 characters,
 * not starting or ending with a hyphen. Same rule as backend/app/Rules/TenantId.php
 * (50, not DNS's 63, so "tenant_" + id fits MySQL's database-name limit).
 */
export const TENANT_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$/

export function isValidTenantSlug(value: string): boolean {
  return TENANT_SLUG_PATTERN.test(value) && !RESERVED_SUBDOMAINS.has(value)
}

/**
 * A pure function (same input → same output, no side effects), which makes it
 * trivial to unit-test. It receives the hostname instead of reading
 * window.location itself for exactly that reason.
 */
export function getAppContext(hostname: string, centralDomain: string): AppContext {
  const host = hostname.toLowerCase()
  const central = centralDomain.toLowerCase()

  if (host === central || host === `www.${central}`) {
    return { kind: 'landing' }
  }

  const suffix = `.${central}`
  if (!host.endsWith(suffix)) {
    return { kind: 'unknown', hostname }
  }

  const subdomain = host.slice(0, -suffix.length)

  if (subdomain === PLATFORM_SUBDOMAIN) {
    return { kind: 'platform' }
  }

  // Exactly one label: "acme" is fine, "shop.acme" is not.
  if (!subdomain.includes('.') && isValidTenantSlug(subdomain)) {
    return { kind: 'tenant', tenantSlug: subdomain }
  }

  return { kind: 'unknown', hostname }
}

/**
 * Builds an absolute URL for another part of the app, e.g. the platform console.
 * Moving between subdomains is a full page load (a different origin), so this
 * is used with <a href>, not React Router's <Link>.
 */
export function buildSubdomainUrl(subdomain: string, centralDomain: string, location: Pick<Location, 'protocol' | 'port'>): string {
  const port = location.port ? `:${location.port}` : ''
  return `${location.protocol}//${subdomain}.${centralDomain}${port}/`
}

/** URL of the landing page on the bare domain, e.g. http://localhost/. */
export function buildHomeUrl(centralDomain: string, location: Pick<Location, 'protocol' | 'port'>): string {
  const port = location.port ? `:${location.port}` : ''
  return `${location.protocol}//${centralDomain}${port}/`
}
