import { buildSubdomainUrl } from '../../app/appContext'

/** Who is signing in from the landing page. Passed on to the shop's login page as ?as=… */
export type ShopSignInRole = 'admin' | 'staff'

export const SHOP_SIGN_IN_LABELS: Record<ShopSignInRole, string> = {
  admin: 'Shop admin sign-in',
  staff: 'Staff sign-in',
}

/** Where the shop's own login page lives, e.g. http://acme.localhost/login?as=staff */
export function buildShopLoginUrl(
  shopCode: string,
  role: ShopSignInRole,
  centralDomain: string,
  location: Pick<Location, 'protocol' | 'port'>,
): string {
  return `${buildSubdomainUrl(shopCode, centralDomain, location)}login?as=${role}`
}
