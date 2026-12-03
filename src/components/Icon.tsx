/** The app's one icon set: 16px grid, round 2px strokes (1.75 for the busier shapes). */
const PATHS = {
  grip: 'M6 3.5h.01M10 3.5h.01M6 8h.01M10 8h.01M6 12.5h.01M10 12.5h.01',
  up: 'M8 13V3M4 7l4-4 4 4',
  down: 'M8 3v10M4 9l4 4 4-4',
  chevronUp: 'M4 10l4-4 4 4',
  chevronDown: 'M4 6l4 4 4-4',
  close: 'M4 4l8 8M12 4l-8 8',
  check: 'M3 8.5 6.5 12 13 4.5',
  external: 'M9.5 2.5h4v4M13.5 2.5 7 9M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3',
  search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM10.5 10.5 14 14',
  sortAsc: 'M4 13V3M1.5 5.5 4 3l2.5 2.5M8.5 4h6M8.5 8h4.5M8.5 12h3',
  sortDesc: 'M4 3v10M1.5 10.5 4 13l2.5-2.5M8.5 4h3M8.5 8h4.5M8.5 12h6',
  trash: 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9',
  bookmark: 'M4.5 2.5h7v11L8 10.5l-3.5 3z',
  person: 'M8 8a2.75 2.75 0 1 0 0-5.5A2.75 2.75 0 0 0 8 8zM2.75 14c.5-2.75 2.6-4 5.25-4s4.75 1.25 5.25 4',
} as const

export type IconName = keyof typeof PATHS

/** 16px unless `className` sets its own `size-*`. */
export default function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const size = /(^|\s)size-/.test(className) ? '' : 'size-4'
  const thin = name === 'external' || name === 'trash' || name === 'bookmark' || name === 'person' || name === 'sortAsc' || name === 'sortDesc'
  return (
    <svg
      viewBox="0 0 16 16"
      className={`shrink-0 ${size} ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'grip' ? 2.5 : thin ? 1.75 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
