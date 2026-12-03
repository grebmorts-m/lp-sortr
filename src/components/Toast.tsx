import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import Icon from './Icon'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastInput {
  message: ReactNode
  actions?: ToastAction[]
}

interface ToastApi {
  show(toast: ToastInput): void
  dismiss(): void
}

const Ctx = createContext<ToastApi | null>(null)

/** How long a toast stays up; long enough to reach Undo, paused while hovered or focused. */
const DURATION_MS = 6000

/** One toast at a time, bottom centre. A new one replaces the old. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastInput & { key: number }) | null>(null)
  const [paused, setPaused] = useState(false)
  const keyRef = useRef(0)

  const dismiss = useCallback(() => setToast(null), [])
  const api = useMemo<ToastApi>(
    () => ({
      show: (t) => {
        keyRef.current += 1
        setToast({ ...t, key: keyRef.current })
      },
      dismiss,
    }),
    [dismiss],
  )

  useEffect(() => {
    if (!toast || paused) return
    const t = setTimeout(dismiss, DURATION_MS)
    return () => clearTimeout(t)
  }, [toast, paused, dismiss])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {toast && (
          <div
            key={toast.key}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className="toast-in pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-1 rounded-xl bg-surface-2 py-1.5 pl-4 pr-1.5 text-sm text-fg shadow-[0_12px_40px_rgb(0_0_0/0.6)] ring-1 ring-line"
          >
            <span className="min-w-0 flex-1 py-1.5 pr-2">{toast.message}</span>
            {toast.actions?.map((a) => (
              <button
                key={a.label}
                type="button"
                className="btn min-h-9 px-3 font-semibold text-lime hover:bg-lime hover:text-bg"
                onClick={() => {
                  a.onClick()
                  dismiss()
                }}
              >
                {a.label}
              </button>
            ))}
            <button type="button" className="btn btn-ghost min-h-9 px-2" onClick={dismiss} aria-label="Dismiss">
              <Icon name="close" />
            </button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useToast outside ToastProvider')
  return ctx
}
