import type { ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { LogIn } from 'lucide-react'
import { Brand } from '../../components/layout/Brand'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { applyServerErrors } from '../../lib/forms'
import { toApiError } from '../../lib/http'
import { useAuth } from './authContext'
import type { LoginRedirectState } from './RequireAuth'
import { loginSchema, type LoginFormValues } from './schemas'

interface LoginPageProps {
  title: string
  subtitle: string
  /** Extra content under the subtitle, e.g. which shop this login is for. */
  details?: ReactNode
  /** Content under the form, e.g. a link back to the website. */
  footer?: ReactNode
}

/**
 * Reads the page a guest was bounced from (see RequireAuth), defaulting to "/".
 *
 * location.state is `unknown`: anything can be stored there, and it survives
 * reloads. Each check narrows the type step by step, so by the return
 * TypeScript knows `state.from` is a string, without an `as` cast.
 */
function redirectTarget(state: unknown): LoginRedirectState['from'] {
  if (typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string') {
    return state.from
  }
  return '/'
}

export function LoginPage({ title, subtitle, details, footer }: LoginPageProps) {
  const { state, login } = useAuth()
  const location = useLocation()

  /*
   * useForm wires up the form:
   *  - register('email') returns the props an <input> needs (name, onChange,
   *    onBlur, ref). Inputs stay "uncontrolled": the DOM holds the value, so
   *    typing doesn't re-render the whole form.
   *  - zodResolver runs loginSchema on submit and fills formState.errors.
   *  - handleSubmit only calls onSubmit when validation passed.
   */
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  // Already signed in (or just signed in): go where the user was heading.
  if (state.status === 'authenticated') {
    return <Navigate to={redirectTarget(location.state)} replace />
  }

  async function onSubmit(values: LoginFormValues) {
    try {
      await login(values) // on success the auth state changes and the <Navigate> above runs
    } catch (error) {
      applyServerErrors(toApiError(error), setError, ['email', 'password'])
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Brand />
      <div className="mt-8 w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        {details}

        {/* noValidate: let Zod do validation instead of the browser's own popups. */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <Input
            label="Email"
            type="email"
            autoComplete="username"
            autoFocus
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />

          {errors.root?.server && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {errors.root.server.message}
            </p>
          )}

          <Button type="submit" icon={LogIn} isLoading={isSubmitting} className="w-full">
            Sign in
          </Button>
        </form>
      </div>
      {footer}
    </main>
  )
}
