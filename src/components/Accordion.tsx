import { useId, type ReactNode } from 'react'

/** Collapsible panel with a full-width header button. Controlled: the parent owns `open`. */
export default function Accordion({
  title,
  summary,
  open,
  onToggle,
  className = '',
  children,
}: {
  title: string
  /** Short muted text on the right of the header, e.g. the current settings. */
  summary?: ReactNode
  open: boolean
  onToggle: () => void
  className?: string
  children: ReactNode
}) {
  const panelId = useId()
  return (
    <div className={`rounded-xl bg-surface ring-1 ring-line ${className}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition hover:bg-surface-2/50"
      >
        <span className="shrink-0">{title}</span>
        {/* Summary only while closed: when open, the controls themselves show it. */}
        <span className="min-w-0 flex-1 truncate text-right font-normal text-muted">{!open && summary}</span>
        <svg
          viewBox="0 0 16 16"
          className={`size-4 shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {/* Grid-rows trick animates height without measuring; inert keeps hidden controls out of tab order. */}
      <div
        id={panelId}
        role="region"
        aria-label={title}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-4 pt-1 pb-4">{children}</div>
        </div>
      </div>
    </div>
  )
}
