import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAlbums } from '../data/AlbumsContext'
import type { Album, Entry } from '../data/types'
import Cover from '../components/Cover'
import AlbumMeta from '../components/AlbumMeta'
import ErrorBanner from '../components/ErrorBanner'
import AlbumDrawer from '../components/AlbumDrawer'
import Icon from '../components/Icon'
import RankingMenu from '../components/RankingMenu'
import Segmented from '../components/Segmented'
import { SkeletonGrid } from '../components/Skeleton'
import { useRankDialog } from '../components/RankDialog'
import { filterEntries, sortEntries, type ShortlistSort } from '../data/shortlistView'

const SORT_KEY = 'lp-sortr:shortlist-sort'
type Order = { sort: ShortlistSort; desc: boolean }

const FIELDS: [ShortlistSort, string][] = [
  ['added', 'Added'],
  ['year', 'Year'],
  ['artist', 'Artist'],
]
/** What each direction means for each field, in words. */
const DIRECTION: Record<ShortlistSort, { desc: string; asc: string; defaultDesc: boolean }> = {
  added: { desc: 'Newest first', asc: 'Oldest first', defaultDesc: true },
  year: { desc: 'Newest first', asc: 'Oldest first', defaultDesc: true },
  artist: { desc: 'Z–A', asc: 'A–Z', defaultDesc: false },
}

function loadSort(): Order {
  try {
    const v = JSON.parse(localStorage.getItem(SORT_KEY) ?? 'null')
    if (v && v.sort in DIRECTION && typeof v.desc === 'boolean') return v
  } catch {
    /* storage unavailable or corrupt */
  }
  return { sort: 'added', desc: true }
}

export default function Shortlist() {
  const { shortlist, remove, loading, error, current } = useAlbums()
  const { openRank } = useRankDialog()
  const [selected, setSelected] = useState<Album | null>(null)
  const closeDrawer = useCallback(() => setSelected(null), [])
  const [query, setQuery] = useState('')
  const [{ sort, desc }, setOrder] = useState(loadSort)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(SORT_KEY, JSON.stringify({ sort, desc }))
    } catch {
      /* not critical */
    }
  }, [sort, desc])

  const visible = useMemo(() => sortEntries(filterEntries(shortlist, query), sort, desc), [shortlist, query, sort, desc])
  const clear = () => {
    setQuery('')
    inputRef.current?.focus()
  }
  const dir = DIRECTION[sort]

  return (
    <div>
      <h1 className="mb-1 flex min-w-0 flex-wrap items-baseline gap-x-2 font-display text-3xl font-semibold">
        Shortlist
        {current && (
          <RankingMenu
            label="switch list"
            className="group flex min-w-0 items-center gap-1 rounded-lg font-sans text-base font-normal text-muted transition hover:text-fg focus-visible:outline-2 focus-visible:outline-lime"
          >
            <span className="min-w-0 truncate" title={current.name}>
              for {current.name}
            </span>
            <Icon name="chevronDown" className="size-4 group-hover:text-lime" />
          </RankingMenu>
        )}
      </h1>
      <p className="mb-6 text-sm text-muted">Albums to listen to next. Once you've heard one, rank it.</p>
      <ErrorBanner message={error} />
      {loading ? (
        <SkeletonGrid label="Loading your shortlist" />
      ) : shortlist.length === 0 ? (
        <div className="max-w-2xl rounded-2xl bg-surface p-6 ring-1 ring-line sm:p-8">
          <h2 className="text-lg font-semibold">Nothing to listen to yet</h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            When a search turns up something you haven't heard, press <span className="font-medium text-fg">Shortlist</span>.
            It waits here until you've listened, then you rank it.
          </p>
          <Link to="/" className="btn btn-primary mt-6 py-2">
            <Icon name="search" />
            Find something to listen to
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Icon name="search" className="pointer-events-none absolute inset-y-0 left-3 my-auto text-muted" />
              <input
                ref={inputRef}
                type="search"
                className="input pl-9 pr-11 [&::-webkit-search-cancel-button]:hidden"
                placeholder="Search your shortlist"
                aria-label="Search your shortlist"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && clear()}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
              />
              {query && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Clear search"
                  title="Clear search"
                  className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg"
                >
                  <Icon name="close" />
                </button>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Segmented
                options={FIELDS}
                value={sort}
                onChange={(s) => setOrder({ sort: s, desc: DIRECTION[s].defaultDesc })}
                label="Sort by"
              />
              <button
                type="button"
                // Wide enough for the longest label, so switching sort doesn't resize the search box.
                className="btn btn-ghost min-h-9 min-w-[8.5rem] justify-start whitespace-nowrap ring-1 ring-line"
                onClick={() => setOrder({ sort, desc: !desc })}
                aria-label={`Order: ${desc ? dir.desc : dir.asc}. Switch to ${desc ? dir.asc : dir.desc}`}
              >
                <Icon name={desc ? 'sortDesc' : 'sortAsc'} />
                {desc ? dir.desc : dir.asc}
              </button>
            </div>
          </div>

          <p className={`text-sm text-muted ${query.trim() ? 'mb-4' : 'sr-only'}`} aria-live="polite">
            {query.trim() && `${visible.length} of ${shortlist.length} album${shortlist.length === 1 ? '' : 's'}`}
          </p>

          {visible.length === 0 ? (
            <p className="py-16 text-center text-muted">
              No shortlisted albums match “{query.trim()}”.{' '}
              <button className="font-medium text-fg underline underline-offset-2 hover:text-lime" onClick={clear}>
                Clear search
              </button>
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visible.map((entry, i) => (
                <ShortlistCard
                  key={entry.id}
                  entry={entry}
                  eager={i < 8}
                  onInfo={() => setSelected(entry)}
                  onRank={() => openRank(entry)}
                  onRemove={() => remove(entry)}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <AlbumDrawer album={selected} onClose={closeDrawer} />
    </div>
  )
}

/** Cover and title open the album; "Rank it" once heard; the bin removes (with Undo in the toast). */
function ShortlistCard({
  entry,
  eager,
  onInfo,
  onRank,
  onRemove,
}: {
  entry: Entry
  eager: boolean
  onInfo: () => void
  onRank: () => void
  onRemove: () => void
}) {
  return (
    <li className="flex flex-col gap-2 rounded-xl bg-surface p-3 ring-1 ring-line">
      <button
        className="group flex min-w-0 flex-col gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
        onClick={onInfo}
        aria-label={`Album info: ${entry.title} by ${entry.artist}`}
      >
        <Cover src={entry.cover} alt="" eager={eager} className="transition group-hover:brightness-110" />
        <AlbumMeta album={entry} />
      </button>
      <div className="mt-auto flex gap-1.5">
        <button className="btn btn-quiet min-h-9 flex-1" onClick={onRank}>
          Rank it
        </button>
        <button
          className="btn btn-ghost size-9 shrink-0 p-0 hover:text-red-300"
          onClick={onRemove}
          aria-label={`Remove ${entry.title} from your shortlist`}
          title="Remove from shortlist"
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  )
}
