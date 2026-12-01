import { useState } from 'react'
import { Check, Copy, KeyRound } from 'lucide-react'
import { Button } from '../../components/ui/Button'

/** Shows a generated password once, with a copy button. Shared by "new user" and "reset password". */
export function OneTimePassword({ email, password, onDone }: { email: string; password: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false)

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="flex items-center gap-2 font-medium">
          <KeyRound className="size-4" aria-hidden="true" /> Copy this password now
        </p>
        <p className="mt-1">It is shown only once. Give it to the staff member in person or through a secure channel.</p>
      </div>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-slate-500">Email</dt>
        <dd className="font-medium text-slate-900">{email}</dd>
        <dt className="text-slate-500">Password</dt>
        <dd className="font-mono font-medium text-slate-900">{password}</dd>
      </dl>
      <div className="flex justify-end gap-3">
        <Button
          variant="secondary"
          icon={copied ? Check : Copy}
          onClick={async () => {
            await navigator.clipboard.writeText(password)
            setCopied(true)
          }}
        >
          {copied ? 'Copied' : 'Copy password'}
        </Button>
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  )
}
