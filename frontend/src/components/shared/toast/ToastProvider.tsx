import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { CircleCheck, CircleX, Info, X } from 'lucide-react'
import { cn } from '../../../utils/cn'
import { ToastContext, type Toast, type ToastTone } from './toastContext'

const TOAST_DURATION_MS = 4000

const toneStyles: Record<ToastTone, { icon: typeof Info; className: string }> = {
  success: { icon: CircleCheck, className: 'text-green-600' },
  error: { icon: CircleX, className: 'text-red-600' },
  info: { icon: Info, className: 'text-brand-600' },
}

/**
 * App-wide toast notifications ("Shop suspended.", "Could not delete…").
 * Any component calls useToast().showToast(); the list renders here, once.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  // useRef: a value that survives re-renders but doesn't cause one when it changes.
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    // Functional update: compute the new list from the latest state, which
    // matters when several toasts are added or removed in quick succession.
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, tone, message }])
      setTimeout(() => dismiss(id), TOAST_DURATION_MS)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext value={value}>
      {children}
      {/* aria-live: screen readers announce new toasts without moving focus. */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2">
        {toasts.map((toast) => {
          const { icon: Icon, className } = toneStyles[toast.tone]
          return (
            <div
              key={toast.id}
              role="status"
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-lg"
            >
              <Icon className={cn('mt-0.5 size-5 shrink-0', className)} aria-hidden="true" />
              <p className="flex-1 text-sm text-slate-800">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="rounded p-0.5 text-slate-500 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext>
  )
}
