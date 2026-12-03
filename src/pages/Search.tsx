import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SearchField } from '../data/musicbrainz'
import { searchAll, type Source } from '../data/search'
import { useAlbums } from '../data/AlbumsContext'
import type { Album } from '../data/types'
import Cover from '../components/Cover'
import AlbumMeta from '../components/AlbumMeta'
import ErrorBanner from '../components/ErrorBanner'
import ListButtons from '../components/ListButtons'
import AlbumDrawer from '../components/AlbumDrawer'
import Segmented from '../components/Segmented'
import Icon from '../components/Icon'
import { SEARCH_INPUT_ID } from '../components/Header'
import { friendlyError } from '../data/errors'
import { normalizeArtist, normalizeTitle } from '../data/normalize'
import RankingMenu from '../components/RankingMenu'

/** Results shown before "Show more"; a common name can return hundreds. */
const PAGE = 48

/** One card per album: reissues, remasters and deluxe editions fold into the first (best-matching) one. */
function collapseEditions(results: Album[]): { album: Album; editions: number }[] {
  const groups = new Map<string, { album: Album; editions: number }>()
  for (const album of results) {
    const key = `${normalizeArtist(album.artist)}\u0000${normalizeTitle(album.title)}`
    const g = groups.get(key)
    if (g) g.editions += 1
    else groups.set(key, { album, editions: 1 })
  }
  return [...groups.values()]
}

/** Thumb typing is slower, so wait a little longer before searching to avoid a request per letter. */
const DEBOUNCE_MS = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 650 : 400

const PARTIAL: Record<Source, string> = {
  itunes: 'Apple Music search is unavailable right now (probably rate-limited), so these are MusicBrainz results only. Try again in a minute.',
  musicbrainz: 'MusicBrainz is unavailable right now, so these are Apple Music results only.',
}

const FIELDS: [SearchField, string][] = [
  ['all', 'All'],
  ['artist', 'Artist'],
  ['album', 'Album'],
]

export default function Search() {
  const [q, setQ] = useState('')
  const [field, setField] = useState<SearchField>('all')
  const inputRef = useRef<HTMLInputElement>(null)
  const clear = () => {
    setQ('')
    inputRef.current?.focus()
  }
  const [results, setResults] = useState<Album[]>([])
  const [busy, setBusy] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [partial, setPartial] = useState<Source | null>(null)
  const [selected, setSelected] = useState<Album | null>(null)
  const closeDrawer = useCallback(() => setSelected(null), [])
  const { error, highlight, rankings, current } = useAlbums()
  const cards = useMemo(() => collapseEditions(results), [results])
  const [shown, setShown] = useState(PAGE)
  useEffect(() => setShown(PAGE), [q, field])

  useEffect(() => {
    const term = q.trim()
    if (term.length < 2) {
      setResults([])
      setSearchError(null)
      setPartial(null)
      setBusy(false)
      return
    }
    const ctrl = new AbortController()
    // Debounce: iTunes allows ~20 requests/minute, MusicBrainz ~1/second.
    const t = setTimeout(async () => {
      setBusy(true)
      setSearchError(null)
      setPartial(null)
      try {
        // Updates twice: iTunes (fast) first, then merged with MusicBrainz.
        await searchAll(term, field, setResults, ctrl.signal, setPartial)
      } catch (e) {
        if (!ctrl.signal.aborted) setSearchError(friendlyError(e, 'search'))
      } finally {
        if (!ctrl.signal.aborted) setBusy(false)
      }
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [q, field])

  return (
    <div>
      {/* Options sit right of the bar; below it on narrow screens. Same 0.75rem gap either way. */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute inset-y-0 left-3.5 my-auto size-5 text-muted" />
          <input
            ref={inputRef}
            id={SEARCH_INPUT_ID}
            type="search"
            aria-label="Search for albums"
            className="input pl-11 pr-16 text-lg [&::-webkit-search-cancel-button]:hidden"
            placeholder={field === 'artist' ? 'Search by artist…' : field === 'album' ? 'Search by album title…' : 'Search albums or artists…'}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && clear()}
            // Keep the phone keyboard from rewriting names ("joni" → "join").
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            autoFocus
          />
          <div className="absolute inset-y-0 right-2 flex items-center gap-1.5">
            {busy && (
              <div className="size-5 animate-spin rounded-full border-2 border-line border-t-lime" aria-hidden />
            )}
            {q && (
              <button
                type="button"
                onClick={clear}
                aria-label="Clear search"
                title="Clear search"
                className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-lime"
              >
                <Icon name="close" />
              </button>
            )}
          </div>
        </div>

        <Segmented options={FIELDS} value={field} onChange={setField} label="Search in" className="shrink-0 self-start sm:self-auto" />
      </div>

      <ErrorBanner message={searchError ?? error} />
      {partial && !searchError && (
        <p role="status" className="mb-4 rounded-lg bg-surface px-3 py-2 text-sm text-muted ring-1 ring-line">
          {PARTIAL[partial]}
        </p>
      )}

      {/* One live region for the search's progress and outcome. */}
      <div role="status" aria-live="polite">
        {results.length === 0 && !busy && q.trim().length < 2 && (
          <p className="py-16 text-center text-muted">Find an album, then rank it or save it for later.</p>
        )}
        {results.length === 0 && !busy && q.trim().length >= 2 && !searchError && (
          <div className="py-16 text-center text-muted">
            <p>
              No albums found for “<span className="text-fg">{q.trim()}</span>”.
              {field === 'all' ? ' Check the spelling, or try just the artist or the title.' : ''}
            </p>
            {field !== 'all' && (
              <button type="button" className="btn btn-ghost mt-3 ring-1 ring-line" onClick={() => setField('all')}>
                Search in All instead of {field === 'artist' ? 'Artist' : 'Album'}
              </button>
            )}
          </div>
        )}
        {busy && results.length === 0 && <p className="sr-only">Searching…</p>}
        {results.length > 0 && (
          <p className="mb-3 text-sm text-muted">
            {cards.length} album{cards.length === 1 ? '' : 's'}
            {busy && <span> · still searching…</span>}
          </p>
        )}
      </div>
      {/* With several lists, say which one "Rank it" goes into, and let it be changed here. */}
      {results.length > 0 && rankings.length > 1 && current && (
        <div className="-mt-2 mb-3 flex items-center gap-1 text-sm text-muted">
          Ranking into
          <RankingMenu
            label="change list"
            className="group inline-flex min-h-9 min-w-0 items-center gap-1 rounded-lg px-1 font-medium text-fg transition hover:text-lime focus-visible:outline-2 focus-visible:outline-lime"
          >
            <span className="truncate">{current.name}</span>
            <Icon name="chevronDown" className="text-muted group-hover:text-lime" />
          </RankingMenu>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {cards.slice(0, shown).map(({ album, editions }) => (
          <li
            key={album.id}
            className={`flex flex-col gap-2 rounded-xl bg-surface p-3 ring-1 ring-line ${highlight?.id === album.id ? 'landed' : ''}`}
          >
            <button
              className="group flex min-w-0 flex-col gap-2 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              onClick={() => setSelected(album)}
              aria-label={`Album info: ${album.title} by ${album.artist}`}
            >
              <Cover src={album.cover} alt="" className="transition group-hover:brightness-110" />
              <AlbumMeta album={album} />
              {editions > 1 && <span className="-mt-1 text-xs text-muted">+{editions - 1} other edition{editions > 2 ? 's' : ''}</span>}
            </button>
            <ListButtons album={album} className="mt-auto" />
          </li>
        ))}
      </ul>
      {cards.length > shown && (
        <div className="mt-6 flex justify-center">
          <button type="button" className="btn btn-ghost min-h-10 px-4 ring-1 ring-line" onClick={() => setShown((n) => n + PAGE)}>
            Show more <span className="tabular-nums text-muted">({cards.length - shown} left)</span>
          </button>
        </div>
      )}

      <AlbumDrawer album={selected} onClose={closeDrawer} />
    </div>
  )
}
