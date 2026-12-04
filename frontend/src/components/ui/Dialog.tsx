import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  /** Buttons at the bottom right. */
  footer?: ReactNode
}

/**
 * A modal dialog built on the browser's native <dialog> element.
 *
 * showModal() gives us, for free: a backdrop, focus kept inside the dialog,
 * Escape to close, and the rest of the page made inert. React only has to
 * call showModal()/close() when `open` changes. That is "synchronising with
 * the outside world" again, so a useEffect with a ref to the DOM element.
 */
export function Dialog({ open, onClose, title, description, children, footer }: DialogProps) {
  // useRef gives access to the real DOM node after React renders it.
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      // Fired when the browser closes it (Escape key): keep React state in sync.
      onClose={onClose}
      aria-labelledby="dialog-title"
      className="m-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-900/40"
    >
      {/* Render the content only while open, so forms start fresh each time. */}
      {open && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="dialog-title" className="text-lg font-semibold text-slate-900">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close dialog"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-5">{children}</div>
          {footer && <div className="mt-6 flex justify-end gap-3">{footer}</div>}
        </div>
      )}
    </dialog>
  )
}
