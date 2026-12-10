import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAlbums } from '../data/AlbumsContext'
import type { Album, Entry } from '../data/types'
import Cover from '../components/Cover'
import AlbumMeta from '../components/AlbumMeta'
import ErrorBanner from '../components/ErrorBanner'
import AlbumDrawer from '../components/AlbumDrawer'
import Icon from '../components/Icon'
import RankingMenu from '../components/RankingMenu'
import { useRankDialog } from '../components/RankDialog'
import { CopyButton, useRankingDialogs } from '../components/RankingDialogs'
import { SkeletonRows } from '../components/Skeleton'
import { shareUrl, useShares } from '../data/shares'
import type { OwnShare } from '../data/types'

/** The top of the shelf: these get bigger covers and lime numerals. */
const TOP = 3

export default function Ranking() {
  const { ranked, reorder, loading, error, current } = useAlbums()
  const [selected, setSelected] = useState<Album | null>(null)
  const closeDrawer = useCallback(() => setSelected(null), [])
  const [find, setFind] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = ranked.findIndex((e) => e.id === active.id)
    const to = ranked.findIndex((e) => e.id === over.id)
    reorder('ranked', from, to)
  }

  const q = find.trim().toLowerCase()
  const isMatch = (e: Entry) => q !== '' && (e.title.toLowerCase().includes(q) || e.artist.toLowerCase().includes(q))
  const matchIds = q ? ranked.filter(isMatch).map((e) => e.id) : []

  return (
    <div>
      <h1 className="mb-1 flex min-w-0 max-w-full font-display text-3xl font-semibold">
        <RankingMenu
          label="switch list"
          className="group flex min-w-0 items-center gap-1.5 rounded-lg text-left transition hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
        >
          <span className="min-w-0 truncate" title={current?.name}>
            {current?.name ?? 'Your ranking'}
          </span>
          <Icon name="chevronDown" className="size-5 text-muted group-hover:text-lime" />
        </RankingMenu>
      </h1>
      {ranked.length > 0 && (
        <p className="mb-6 text-sm text-muted">
          #1 is your favourite. Drag to reorder, or <span className="pointer-coarse:hidden">click</span><span className="hidden pointer-coarse:inline">tap</span> a rank number to move an album anywhere.
        </p>
      )}
      {current && <SharedLinks rankingId={current.id} />}
      <ErrorBanner message={error} />
      {loading ? (
        <div className="mt-6">
          <SkeletonRows label="Loading your ranking" />
        </div>
      ) : ranked.length === 0 ? (
        <EmptyRanking />
      ) : (
        <>
          {ranked.length > 8 && <FindBar value={find} onChange={setFind} matchIds={matchIds} />}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={ranked.map((e) => e.id)} strategy={verticalListSortingStrategy}>
              <ol className="flex flex-col gap-2" aria-label={`${current?.name ?? 'Your ranking'}, ${ranked.length} albums`}>
                {ranked.map((entry, i) => (
                  <RankRow
                    key={entry.id}
                    entry={entry}
                    rank={i + 1}
                    total={ranked.length}
                    match={isMatch(entry)}
                    dim={q !== '' && !isMatch(entry)}
                    onInfo={() => setSelected(entry)}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        </>
      )}

      <AlbumDrawer album={selected} onClose={closeDrawer} />
    </div>
  )
}

/** Shown before anything is ranked: the loop in three steps, and the way in. */
function EmptyRanking() {
  return (
    <div className="mt-6 max-w-2xl rounded-2xl bg-surface p-6 ring-1 ring-line sm:p-8">
      <h2 className="text-lg font-semibold">Nothing ranked yet</h2>
      <ol className="mt-4 flex flex-col gap-3 text-sm text-muted sm:max-w-md">
        {[
          ['Find an album', "Search by title or artist. Covers come from Apple Music and MusicBrainz."],
          ['Rank it, or save it for later', "Heard it? Rank it. Haven't yet? Put it on your shortlist."],
          ['Decide what it beats', 'Answer "more or less than…?" a few times and it lands in its place.'],
        ].map(([title, body], i) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold tabular-nums text-fg">
              {i + 1}
            </span>
            <span>
              <span className="font-medium text-fg">{title}.</span> {body}
            </span>
          </li>
        ))}
      </ol>
      <Link to="/" className="btn btn-primary mt-6 py-2">
        <Icon name="search" />
        Search for an album
      </Link>
    </div>
  )
}

/** Type to light up matching rows; Enter jumps to the next one. */
function FindBar({ value, onChange, matchIds }: { value: string; onChange: (v: string) => void; matchIds: string[] }) {
  const [at, setAt] = useState(0)
  const jump = useCallback((id: string | undefined) => {
    if (id) document.getElementById(`rank-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [])
  const first = matchIds[0]
  useEffect(() => {
    setAt(0)
    jump(first)
  }, [value, first, jump])

  return (
    <div className="mb-3 flex items-center gap-3">
      <div className="relative min-w-0 flex-1 sm:max-w-xs">
        <Icon name="search" className="pointer-events-none absolute inset-y-0 left-3 my-auto text-muted" />
        <input
          type="search"
          className="input py-1.5 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
          placeholder="Find in this ranking"
          aria-label="Find in this ranking"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onChange('')
            if (e.key === 'Enter' && matchIds.length) {
              const next = (at + 1) % matchIds.length
              setAt(next)
              jump(matchIds[next])
            }
          }}
        />
      </div>
      <span className="text-xs tabular-nums text-muted" aria-live="polite">
        {value.trim() &&
          (matchIds.length ? `${at + 1} of ${matchIds.length}${matchIds.length > 1 ? ' · Enter for next' : ''}` : 'No matches')}
      </span>
    </div>
  )
}

function RankRow({
  entry,
  rank,
  total,
  match,
  dim,
  onInfo,
}: {
  entry: Entry
  rank: number
  total: number
  match: boolean
  dim: boolean
  onInfo: () => void
}) {
  const { reorder, highlight } = useAlbums()
  const { openRank } = useRankDialog()
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: entry.id,
  })
  const top = rank <= TOP
  const landed = highlight?.id === entry.id
  const rowRef = useRef<HTMLLIElement | null>(null)

  // A row that just landed scrolls into view.
  useEffect(() => {
    if (landed) rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [landed, highlight?.key])

  return (
    <li
      id={`rank-${entry.id}`}
      ref={(el) => {
        setNodeRef(el)
        rowRef.current = el
      }}
      // Re-keying the class restarts the glow when the same row lands again.
      key={landed ? `landed-${highlight?.key}` : undefined}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-1 rounded-xl bg-surface py-1.5 pr-2 ring-1 transition-opacity sm:gap-2 sm:pr-3 ${
        isDragging ? 'relative z-10 shadow-lg ring-lime' : match ? 'ring-lime/60' : 'ring-line'
      } ${top && rank === Math.min(TOP, total) && total > TOP ? 'mb-3' : ''} ${dim ? 'opacity-45' : ''} ${landed ? 'landed' : ''}`}
    >
      <button
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag ${entry.title}`}
        className="grid h-11 w-9 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-muted transition hover:text-fg focus-visible:outline-2 focus-visible:outline-lime active:cursor-grabbing"
      >
        <Icon name="grip" />
      </button>
      <button
        type="button"
        onClick={() => openRank(entry)}
        title={`Move ${entry.title} to another rank`}
        aria-label={`Rank ${rank}. Move ${entry.title} to another rank`}
        // On touch there's no hover to reveal it's a button, so it rests with a hairline ring.
        className={`grid h-11 shrink-0 place-items-center rounded-lg font-semibold tabular-nums transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-lime pointer-coarse:ring-1 pointer-coarse:ring-line ${
          top ? 'w-11 text-2xl text-lime' : 'w-10 text-lg text-muted hover:text-fg'
        }`}
      >
        {rank}
      </button>
      <button
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg py-0.5 pr-1 text-left transition hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-lime"
        onClick={onInfo}
        aria-label={`Album info: ${entry.title} by ${entry.artist}`}
      >
        <Cover src={entry.cover} alt="" size="sm" eager={rank <= 12} className={`shrink-0 ${top ? 'size-[4.5rem]' : 'size-14'}`} />
        <AlbumMeta album={entry} wrap size={top ? 'lg' : 'md'} />
      </button>
      {/* On phones the handle and the rank number cover moving; the arrows would squeeze the titles. */}
      <div className="hidden shrink-0 items-center sm:flex">
        <button
          className="btn btn-ghost size-9 p-0"
          disabled={rank === 1}
          onClick={() => reorder('ranked', rank - 1, rank - 2)}
          aria-label={`Move ${entry.title} up`}
        >
          <Icon name="up" />
        </button>
        <button
          className="btn btn-ghost size-9 p-0"
          disabled={rank === total}
          onClick={() => reorder('ranked', rank - 1, rank)}
          aria-label={`Move ${entry.title} down`}
        >
          <Icon name="down" />
        </button>
      </div>
    </li>
  )
}

/** This ranking's shared snapshots, with copy and unshare. */
function SharedLinks({ rankingId }: { rankingId: string }) {
  const shares = useShares().sharesFor(rankingId)
  const dialogs = useRankingDialogs()
  if (!shares.length) return null

  return (
    <section className="-mt-3 mb-6" aria-labelledby="shared-links-title">
      <h2 id="shared-links-title" className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
        Shared links
      </h2>
      <ul className="flex flex-col gap-1">
        {shares.map((s) => (
          <li key={s.id} className="flex min-w-0 items-center gap-2 text-sm">
            <a
              href={shareUrl(s.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-1 text-fg underline decoration-line underline-offset-4 transition hover:decoration-lime"
              title={`${s.title} (opens in a new tab)`}
            >
              <span className="truncate">{s.title}</span>
              <Icon name="external" className="size-3.5 text-muted" />
            </a>
            <span className="shrink-0 text-xs text-muted">{describe(s)}</span>
            <span className="ml-auto flex shrink-0 gap-1">
              <CopyButton url={shareUrl(s.id)} title={s.title} className="btn btn-ghost min-h-9 px-2 text-xs">
                Copy link
              </CopyButton>
              <button type="button" className="btn btn-ghost min-h-9 px-2 text-xs hover:text-red-300" onClick={() => dialogs.unshare(s)}>
                Unshare
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function describe(s: OwnShare) {
  const range = s.rangeFrom === 1 && s.rangeTo === s.total ? 'all' : `#${s.rangeFrom}–${s.rangeTo}`
  const date = new Date(s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return `${range} · ${date}`
}
