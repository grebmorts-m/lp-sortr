/** Grouped button selector (radio group). */
export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
  stretch = false,
  inset = false,
}: {
  options: [T, string][]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
  /** Fill the width, segments sharing it equally. */
  stretch?: boolean
  /** Sit sunk into a navy surface (Ink track) instead of on the page. */
  inset?: boolean
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`${stretch ? 'flex' : 'inline-flex'} rounded-lg p-1 ring-1 ring-line ${inset ? 'bg-bg' : 'bg-surface'} ${className}`}>
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`rounded-md px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-lime ${stretch ? 'flex-1 py-1.5' : 'py-1'} ${
            value === v
              ? 'bg-surface-2 text-fg ring-1 ring-line'
              : 'text-muted hover:text-fg'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}
