import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { useAlbums } from '../data/AlbumsContext'
import type { Album, Entry } from '../data/types'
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
import AlbumMeta from './AlbumMeta'
import Cover from './Cover'
import Icon from './Icon'
import Segmented from './Segmented'

interface RankDialogApi {
  /** Ask the user where to place `album` in the ranking (or where to move it, if it's ranked). */
  openRank(album: Album): void
}

const Ctx = createContext<RankDialogApi | null>(null)

/** Where focus should start in the dialog's current step; set with `data-autofocus`. */
export function focusFirst(root: ParentNode | null | undefined) {
  root?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
}

/** Phones and tablets: don't open the on-screen keyboard unasked. */
const finePointer = () => typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches

/**
 * Compare answers per album, kept for this visit, so closing the dialog by accident (Esc, a stray
 * tap outside) doesn't throw them away. Keyed by the list it was comparing against.
 */
const compareMemory = new Map<string, { sig: string; range: [number, number]; history: [number, number][] }>()

export function RankDialogProvider({ children }: { children: ReactNode }) {
  const [album, setAlbum] = useState<Album | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const close = useCallback(() => ref.current?.close(), [])

  useEffect(() => {
    const d = ref.current
    if (album && d && !d.open) {
      d.showModal()
      // React's autoFocus fires before showModal() and is lost; place focus once the dialog is open.
      focusFirst(d)
    }
  }, [album])

  const api = useMemo<RankDialogApi>(() => ({ openRank: setAlbum }), [])

  return (
    <Ctx.Provider value={api}>
      {children}
      <dialog
        ref={ref}
        onClose={() => {
          setAlbum(null)
          // If the button that opened it is gone (the card left the shortlist), don't leave focus on <body>.
          requestAnimationFrame(() => {
            if (document.activeElement === document.body) document.getElementById('main')?.focus()
          })
        }}
        // Clicks on the dialog element itself (not its content) are backdrop clicks. Once you've
        // started answering, a stray tap outside shouldn't close it; Cancel and Esc still do.
        onClick={(e) => e.target === e.currentTarget && !ref.current?.querySelector('[data-dirty]') && close()}
        aria-labelledby="rank-dialog-title"
        // Anchored near the top so it doesn't jump when its height changes between steps.
        className="mx-auto mb-auto mt-[max(0.5rem,6dvh)] w-[min(34rem,calc(100vw-1rem))] rounded-2xl bg-surface p-0 text-fg shadow-2xl backdrop:bg-bg/60"
      >
        {album && <RankForm key={album.id} album={album} onDone={close} />}
      </dialog>
    </Ctx.Provider>
  )
}

export function useRankDialog() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useRankDialog outside RankDialogProvider')
  return ctx
}

const NEW_ID = '__new__'
type Mode = 'compare' | 'list'
const MODE_KEY = 'lp-sortr:rank-mode'
/** Below this many ranked albums, comparing one by one isn't worth it. */
const COMPARE_MIN = 4

function loadMode(): Mode {
  try {
    return localStorage.getItem(MODE_KEY) === 'list' ? 'list' : 'compare'
  } catch {
    return 'compare'
  }
}

function RankForm({ album, onDone }: { album: Album; onDone: () => void }) {
  const { ranked, addTo, rankOf, current, rankings } = useAlbums()
  const formRef = useRef<HTMLFormElement>(null)
  // If it's already ranked, this is a move: place it among the others, starting where it is.
  const currentRank = rankOf(album)
  const self = currentRank ? ranked[currentRank - 1] : null
  const others = useMemo(() => (self ? ranked.filter((e) => e !== self) : ranked), [ranked, self])
  const total = others.length + 1
  const moving = self !== null

  /** Insertion index 0…others.length; the album's rank is slot + 1. */
  const [slot, setSlot] = useState(moving ? currentRank! - 1 : others.length)
  const [mode, setModeRaw] = useState<Mode>(() => (moving || others.length < COMPARE_MIN ? 'list' : loadMode()))
  const setMode = (m: Mode) => {
    setModeRaw(m)
    try {
      localStorage.setItem(MODE_KEY, m)
    } catch {
      /* not critical */
    }
  }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Comparing: did they finish (slot is then the answer)?
  const [compared, setCompared] = useState(false)

  const clamp = (s: number) => Math.max(0, Math.min(others.length, s))
  const place = (s: number) => setSlot(clamp(s))

  const save = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    // Keep the dialog open until it's saved, so a failure can be shown and retried here.
    const err = await addTo(album, 'ranked', slot, { quiet: true })
    setBusy(false)
    if (err) setError(err)
    else onDone()
  }

  const choosing = mode === 'compare' && !compared && others.length > 0

  // Each step decides where focus starts: More when comparing, the confirm button once it has
  // landed, the rank field when picking with a mouse. Runs after the step has rendered.
  useEffect(() => {
    if (formRef.current?.closest('dialog')?.open) focusFirst(formRef.current)
  }, [mode, compared])

  return (
    <form
      ref={formRef}
      method="dialog"
      onSubmit={(e) => {
        e.preventDefault()
        if (!choosing) save()
      }}
      className="flex max-h-[88dvh] flex-col"
      data-dirty={compared ? '' : undefined}
    >
      <div className="flex items-center gap-3 border-b border-line p-4">
        <Cover src={album.cover} alt="" size="sm" eager className="size-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 id="rank-dialog-title" className="truncate text-xs font-medium uppercase tracking-wide text-muted">
            {moving ? `Move in ${current?.name ?? 'your ranking'} · now #${currentRank}` : `Rank in ${current?.name ?? 'your ranking'}`}
            {rankings.length > 1 && <span className="sr-only"> (one of your {rankings.length} lists)</span>}
          </h2>
          <AlbumMeta album={album} />
        </div>
      </div>

      {others.length === 0 ? (
        <p className="p-8 text-center text-fg/80">This will be your first ranked album. 🎉</p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
          {others.length >= COMPARE_MIN - 2 && (
            <Segmented
              options={[
                ['compare', 'Compare'],
                ['list', 'Pick a spot'],
              ]}
              value={mode}
              onChange={(m) => {
                setMode(m)
                setCompared(false)
              }}
              label="How to place it"
              stretch
              inset
            />
          )}
          {mode === 'compare' && !compared ? (
            <Compare
              key={String(compared)}
              album={album}
              others={others}
              onPlaced={(s) => {
                compareMemory.delete(album.id)
                setSlot(s)
                setCompared(true)
              }}
            />
          ) : (
            <>
              {mode === 'compare' && compared && (
                <p className="text-sm text-muted">
                  It lands at <span className="font-semibold tabular-nums text-fg">#{slot + 1}</span>. Nudge it if that's not quite
                  right, or{' '}
                  <button
                    type="button"
                    className="font-medium text-fg underline underline-offset-2 hover:text-lime"
                    onClick={() => {
                      compareMemory.delete(album.id)
                      setCompared(false)
                    }}
                  >
                    compare again
                  </button>
                  .
                </p>
              )}
              <PickSpot album={album} others={others} slot={slot} total={total} place={place} focusNumber={!compared && finePointer()} landed={compared} />
            </>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mx-4 mb-3 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className="btn btn-ghost ring-1 ring-line" onClick={onDone}>
          Cancel
        </button>
        {!choosing && (
          <button
            type="submit"
            data-autofocus={compared || !finePointer() ? '' : undefined}
            className="btn btn-primary min-w-32"
            disabled={busy || (moving && slot === currentRank! - 1)}>
            {busy ? 'Saving…' : moving ? `Move to #${slot + 1}` : `Rank as #${slot + 1}`}
          </button>
        )}
      </div>
    </form>
  )
}

/**
 * Binary insertion: "is it better than X?" until there's one gap left. About log2(n) questions:
 * 8 for 200 albums. Answers can be taken back.
 */
function Compare({ album, others, onPlaced }: { album: Album; others: Entry[]; onPlaced: (slot: number) => void }) {
  // Answers only carry over if the list is the same as when they were given.
  const sig = others.map((e) => e.id).join('|')
  const kept = compareMemory.get(album.id)
  const resume = kept?.sig === sig ? kept : null
  const [range, setRange] = useState<[number, number]>(resume?.range ?? [0, others.length])
  const [history, setHistory] = useState<[number, number][]>(resume?.history ?? [])
  useEffect(() => {
    if (history.length) compareMemory.set(album.id, { sig, range, history })
    else compareMemory.delete(album.id)
  }, [album.id, sig, range, history])
  const [lo, hi] = range
  const mid = Math.floor((lo + hi) / 2)
  const rival = others[mid]
  const left = Math.ceil(Math.log2(hi - lo + 1))

  const answer = (better: boolean) => {
    const next: [number, number] = better ? [lo, mid] : [mid + 1, hi]
    if (next[0] === next[1]) return onPlaced(next[0])
    setHistory((h) => [...h, range])
    setRange(next)
  }
  const back = () => {
    const prev = history.at(-1)
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setRange(prev)
  }

  // ↑ or ← more, ↓ or → less, Backspace takes the last answer back. Listens on the whole dialog
  // (except the mode switch, whose arrows change mode), so it works wherever focus is.
  const answerRef = useRef({ answer, back })
  answerRef.current = { answer, back }
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const dialog = rootRef.current?.closest('dialog')
    if (!dialog) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement).closest('[role=radiogroup], input')) return
      const { answer, back } = answerRef.current
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') answer(true)
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') answer(false)
      else if (e.key === 'Backspace') back()
      else return
      e.preventDefault()
    }
    dialog.addEventListener('keydown', onKey)
    return () => dialog.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div ref={rootRef} className="flex flex-col gap-4" data-dirty={history.length ? '' : undefined}>
      <p className="text-balance text-center text-lg font-medium" aria-live="polite">
        Do you like <span className="font-semibold">{album.title}</span> more than <span className="font-semibold">{rival.title}</span>?
      </p>
      <div className="grid grid-cols-2 gap-3">
        <figure className="flex min-w-0 flex-col gap-2">
          <Cover src={album.cover} alt="" size="md" eager className="ring-2 ring-lime" />
          <figcaption className="min-w-0 text-sm">
            <span className="block truncate font-medium">{album.title}</span>
            <span className="block truncate text-muted">New</span>
          </figcaption>
        </figure>
        <figure className="flex min-w-0 flex-col gap-2">
          <Cover src={rival.cover} alt="" size="md" eager />
          <figcaption className="min-w-0 text-sm">
            <span className="block truncate font-medium">{rival.title}</span>
            <span className="block truncate text-muted">
              <span className="tabular-nums">#{mid + 1}</span> · {rival.artist}
            </span>
          </figcaption>
        </figure>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" data-autofocus className="btn btn-quiet min-h-11 text-base" onClick={() => answer(true)}>
          <Icon name="up" />
          More
        </button>
        <button type="button" className="btn btn-quiet min-h-11 text-base" onClick={() => answer(false)}>
          <Icon name="down" />
          Less
        </button>
      </div>
      <div className="flex items-center justify-between text-xs text-muted">
        <button type="button" className="btn btn-ghost -ml-2 min-h-11 px-3 text-xs" onClick={back} disabled={!history.length}>
          Take back
        </button>
        <span className="tabular-nums">
          About {left} question{left === 1 ? '' : 's'} left
          <span className="hidden pointer-fine:inline"> · ↑ more, ↓ less</span>
        </span>
      </div>
    </div>
  )
}

/** The list as it will look, with the album at `slot`: type a rank, nudge, drag, or click a row. */
function PickSpot({
  album,
  others,
  slot,
  total,
  place,
  focusNumber,
  landed = false,
}: {
  album: Album
  others: Entry[]
  slot: number
  total: number
  place: (s: number) => void
  focusNumber: boolean
  /** Compare already placed it; the line above says where, so skip the instruction. */
  landed?: boolean
}) {
  const [numText, setNumText] = useState(String(slot + 1))
  const [find, setFind] = useState('')
  const newRowRef = useRef<HTMLLIElement>(null)
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => setNumText(String(slot + 1)), [slot])

  // Keep the album being placed in view as it moves.
  useEffect(() => {
    newRowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [slot])

  const q = find.trim().toLowerCase()
  const matches = (e: Entry) => q !== '' && (e.title.toLowerCase().includes(q) || e.artist.toLowerCase().includes(q))
  // Jump to the first match while typing.
  useEffect(() => {
    if (!q) return
    const i = others.findIndex(matches)
    if (i !== -1) listRef.current?.querySelector(`[data-row="${i}"]`)?.scrollIntoView({ block: 'center' })
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps -- only on a new query
  const matchCount = q ? others.filter(matches).length : 0

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const rows: (Entry | typeof NEW_ID)[] = [...others.slice(0, slot), NEW_ID, ...others.slice(slot)]
  const ids = rows.map((r) => (r === NEW_ID ? NEW_ID : r.id))

  const onDragEnd = ({ over }: DragEndEvent) => {
    if (!over) return
    const to = ids.indexOf(String(over.id))
    if (to !== -1) place(to)
  }

  return (
    <>
      <p className="text-sm text-fg/80 empty:hidden" aria-live="polite">
        {q
          ? matchCount
            ? `${matchCount} match${matchCount === 1 ? '' : 'es'}. Choose one to put yours above it.`
            : 'No albums match.'
          : landed
            ? ''
            : (
              <>
                <span className="pointer-coarse:hidden">Click</span>
                <span className="hidden pointer-coarse:inline">Tap</span> where it goes
                <span className="pointer-coarse:hidden">, or drag it</span>.
              </>
            )}
      </p>
      <div className="flex items-center gap-2 text-sm">
        <label className="flex shrink-0 items-center gap-2">
          <span className="sr-only">Rank</span>
          <span aria-hidden className="text-muted">
            #
          </span>
          <input
            type="number"
            inputMode="numeric"
            data-autofocus={focusNumber ? '' : undefined}
            min={1}
            max={total}
            className="input w-16 py-1 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            value={numText}
            onChange={(e) => {
              setNumText(e.target.value)
              const n = Number(e.target.value)
              if (Number.isInteger(n) && n >= 1 && n <= total) place(n - 1)
            }}
            onBlur={() => place(Math.round(Number(numText) || total) - 1)}
          />
          <span className="text-muted">
            of <span className="tabular-nums">{total}</span>
          </span>
        </label>
        {others.length > 8 && (
          <div className="relative min-w-0 flex-1">
            <Icon name="search" className="pointer-events-none absolute inset-y-0 left-2.5 my-auto size-4 text-muted" />
            <input
              type="search"
              className="input py-1 pl-8 text-sm [&::-webkit-search-cancel-button]:hidden"
              placeholder="Find an album"
              aria-label="Find an album in your ranking"
              value={find}
              onChange={(e) => setFind(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault()
                if (e.key === 'Escape' && find) {
                  e.preventDefault()
                  setFind('')
                }
              }}
            />
          </div>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol
            ref={listRef}
            aria-label="Your ranking"
            className="h-[min(26rem,50dvh)] overflow-y-auto overscroll-contain rounded-xl bg-bg/60 p-1.5 text-sm ring-1 ring-line"
          >
            {rows.map((r, i) =>
              r === NEW_ID ? (
                <NewRow
                  key={NEW_ID}
                  rowRef={newRowRef}
                  rank={i + 1}
                  album={album}
                  canUp={slot > 0}
                  canDown={slot < others.length}
                  onUp={() => place(slot - 1)}
                  onDown={() => place(slot + 1)}
                />
              ) : (
                <OtherRow
                  key={r.id}
                  entry={r}
                  rank={i + 1}
                  index={i < slot ? i : i - 1}
                  match={matches(r)}
                  dim={q !== '' && !matches(r)}
                  onPlaceAbove={() => place(i < slot ? i : i - 1)}
                />
              ),
            )}
            {slot < others.length && (
              <li>
                <button
                  type="button"
                  onClick={() => place(others.length)}
                  className="flex min-h-10 w-full items-center gap-2 rounded-lg py-1 pl-12 pr-2 pointer-coarse:pl-3 text-left text-muted transition hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-lime"
                >
                  <span className="w-7 shrink-0 text-right tabular-nums">{total}</span>
                  <span>Put it last</span>
                </button>
              </li>
            )}
          </ol>
        </SortableContext>
      </DndContext>
    </>
  )
}

function NewRow({
  rowRef,
  rank,
  album,
  canUp,
  canDown,
  onUp,
  onDown,
}: {
  rowRef: RefObject<HTMLLIElement | null>
  rank: number
  album: Album
  canUp: boolean
  canDown: boolean
  onUp: () => void
  onDown: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: NEW_ID,
  })
  return (
    <li
      ref={(el) => {
        setNodeRef(el)
        rowRef.current = el
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative my-1 flex items-center gap-2 rounded-lg bg-lime-soft py-1 pl-1 pr-1 ring-1 ring-lime pointer-coarse:pl-3 ${isDragging ? 'z-10 shadow-lg' : ''}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag ${album.title} to its place`}
        // Touch has the arrows and tap-to-place; the grip is for mouse and keyboard.
        className="grid size-11 shrink-0 cursor-grab touch-none pointer-coarse:hidden place-items-center rounded-md text-lime active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-lime"
      >
        <Icon name="grip" />
      </button>
      <span className="w-7 shrink-0 text-right font-semibold tabular-nums text-lime">{rank}</span>
      <Cover src={album.cover} alt="" size="sm" eager className="size-8 shrink-0" />
      <span className="line-clamp-2 min-w-0 flex-1 font-medium leading-snug">{album.title}</span>
      <button type="button" className="btn btn-ghost size-11 shrink-0 p-0" disabled={!canUp} onClick={onUp} aria-label="Move up one place">
        <Icon name="chevronUp" />
      </button>
      <button type="button" className="btn btn-ghost size-11 shrink-0 p-0" disabled={!canDown} onClick={onDown} aria-label="Move down one place">
        <Icon name="chevronDown" />
      </button>
    </li>
  )
}

function OtherRow({
  rank,
  entry,
  index,
  match,
  dim,
  onPlaceAbove,
}: {
  rank: number
  entry: Entry
  index: number
  match: boolean
  dim: boolean
  onPlaceAbove: () => void
}) {
  // Not draggable, but shifts out of the way while the new album is dragged.
  const { setNodeRef, transform, transition } = useSortable({ id: entry.id, disabled: { draggable: true, droppable: false } })
  return (
    <li ref={setNodeRef} data-row={index} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <button
        type="button"
        onClick={onPlaceAbove}
        aria-label={`Put it at #${rank}, above ${entry.title}`}
        className={`group flex w-full items-center gap-2 rounded-lg py-1 pl-12 pr-2 pointer-coarse:pl-3 text-left transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-lime ${
          match ? 'bg-surface-2 text-fg ring-1 ring-line' : dim ? 'text-faint' : 'text-muted'
        }`}
      >
        <span className="w-7 shrink-0 text-right tabular-nums">{rank}</span>
        <Cover src={entry.cover} alt="" size="sm" className={`size-8 shrink-0 ${dim ? 'opacity-40' : ''}`} />
        <span className="min-w-0 flex-1 truncate">
          <span className={match ? 'font-medium' : 'text-fg/90'}>{entry.title}</span> <span>· {entry.artist}</span>
        </span>
        <span className="hidden shrink-0 text-xs text-lime group-hover:inline">Put it here</span>
      </button>
    </li>
  )
}
