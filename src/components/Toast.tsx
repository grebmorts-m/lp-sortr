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

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
export const UNDO_KEYS = MAC ? '⌘Z' : 'Ctrl+Z'

/** Was the last thing the person did a key press (rather than a click or tap)? */
let lastInputKeyboard = false
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => (lastInputKeyboard = true), true)
  window.addEventListener('pointerdown', () => (lastInputKeyboard = false), true)
}

const editable = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

/**
 * One toast at a time, bottom centre. A new one replaces the old. A toast that follows a key press
 * stays until dismissed, since a keyboard user can't always reach it in time. The latest Undo is
 * also on ⌘Z / Ctrl+Z (outside text fields) until the next change.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastInput & { key: number; sticky: boolean }) | null>(null)
  const [paused, setPaused] = useState(false)
  const keyRef = useRef(0)
  const undoRef = useRef<(() => void) | null>(null)

  const dismiss = useCallback(() => setToast(null), [])
  const api = useMemo<ToastApi>(() => {
    const show = (t: ToastInput) => {
      keyRef.current += 1
      undoRef.current = t.actions?.find((a) => a.label === 'Undo')?.onClick ?? null
      setToast({ ...t, key: keyRef.current, sticky: lastInputKeyboard })
    }
    return { show, dismiss }
  }, [dismiss])

  useEffect(() => {
    if (!toast || paused || toast.sticky) return
    const t = setTimeout(dismiss, DURATION_MS)
    return () => clearTimeout(t)
  }, [toast, paused, dismiss])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Esc puts away a toast that's waiting (outside fields and dialogs, where Esc means something else).
      if (e.key === 'Escape' && !editable(e.target) && !document.querySelector('dialog[open]')) return setToast(null)
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return
      if (editable(e.target) || document.querySelector('dialog[open]')) return
      const undo = undoRef.current
      if (!undo) return
      e.preventDefault()
      undoRef.current = null
      undo()
      keyRef.current += 1
      setToast({ message: 'Undone', key: keyRef.current, sticky: false })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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
                  if (a.label === 'Undo') undoRef.current = null
                  a.onClick()
                  dismiss()
                }}
                title={a.label === 'Undo' ? `Undo (${UNDO_KEYS})` : undefined}
                aria-keyshortcuts={a.label === 'Undo' ? (MAC ? 'Meta+Z' : 'Control+Z') : undefined}
              >
                {a.label}
                {a.label === 'Undo' && (
                  <kbd className="hidden font-sans text-xs font-normal opacity-70 pointer-fine:inline">{UNDO_KEYS}</kbd>
                )}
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
