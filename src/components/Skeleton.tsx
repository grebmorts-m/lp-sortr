/** Placeholder rows shaped like the ranking, shown while lists load. */
export function SkeletonRows({ count = 6, label = 'Loading' }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex animate-pulse flex-col gap-2">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl bg-surface p-2 pr-3 ring-1 ring-line">
          <div className="ml-11 h-4 w-5 rounded bg-surface-2" />
          <div className="size-14 shrink-0 rounded-md bg-surface-2" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="h-4 rounded bg-surface-2" style={{ width: `${40 + ((i * 23) % 35)}%` }} />
            <div className="h-3 rounded bg-surface-2" style={{ width: `${25 + ((i * 17) % 20)}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Placeholder cards shaped like the cover grid. */
export function SkeletonGrid({ count = 8, label = 'Loading' }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="grid animate-pulse grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-xl bg-surface p-3 ring-1 ring-line">
          <div className="aspect-square rounded-md bg-surface-2" />
          <div className="h-4 w-3/4 rounded bg-surface-2" />
          <div className="h-3 w-1/2 rounded bg-surface-2" />
          <div className="mt-1 h-8 rounded-lg bg-surface-2" />
        </div>
      ))}
    </div>
  )
}
