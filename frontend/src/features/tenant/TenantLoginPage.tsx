import { useSearchParams } from 'react-router'
import { ArrowLeft, Store } from 'lucide-react'
import { buildHomeUrl } from '../../app/appContext'
import { LoginPage } from '../auth/LoginPage'
import { useTenant } from './tenantContext'

interface TenantLoginPageProps {
  centralDomain: string
}

/**
 * Sign-in for a shop's admins and staff, titled with the shop's real name.
 *
 * The shop code is the subdomain itself (acme.localhost → "acme"), so a login
 * here is always scoped to one shop. The website (localhost) asks for that code
 * first and sends people here with ?as=admin or ?as=staff.
 */
export function TenantLoginPage({ centralDomain }: TenantLoginPageProps) {
  const tenant = useTenant()
  const [searchParams] = useSearchParams()
  const as = searchParams.get('as')

  const subtitle =
    as === 'admin'
      ? 'Shop admin sign-in.'
      : as === 'staff'
        ? 'Staff sign-in.'
        : 'Staff sign-in for administrators and cashiers.'

  return (
    <LoginPage
      title={`Sign in to ${tenant.name}`}
      subtitle={subtitle}
      details={
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          <Store className="size-4 text-slate-400" aria-hidden="true" />
          Shop code: <span className="font-mono font-medium text-slate-900">{tenant.id}</span>
        </p>
      }
      footer={
        <a
          href={buildHomeUrl(centralDomain, window.location)}
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Not your shop? Back to KiraSettle
        </a>
      }
    />
  )
}
