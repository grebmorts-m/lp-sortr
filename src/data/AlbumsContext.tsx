import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast, type ToastInput } from '../components/Toast'
import { useCoverUpgrade } from './coverUpgrade'
import { friendlyError } from './errors'
import { DEFAULT_RANKING_NAME, newRanking } from './localStore'
import { sameAlbum } from './normalize'
import type { Album, AlbumStore, Entry, ListName, Ranking } from './types'

interface AlbumsApi {
  loading: boolean
  error: string | null
  /** All ranking lists, oldest first. */
  rankings: Ranking[]
  /** The selected ranking; everything below is scoped to it. */
  current: Ranking | null
  selectRanking(id: string): void
  /** Create a ranking and select it. */
  createRanking(name: string): Promise<void>
  renameRanking(id: string, name: string): Promise<void>
  /** Delete a ranking with its shortlist. The last remaining ranking can't be deleted. */
  deleteRanking(id: string): Promise<void>

  /** How many albums a ranking holds, for confirmations. */
  countsFor(rankingId: string): { ranked: number; shortlist: number }

  ranked: Entry[]
  shortlist: Entry[]
  /** The ranked album that just landed or moved; its row briefly lights up. `key` re-triggers it. */
  highlight: { id: string; key: number } | null
  /** Which list the album (or the same album from another source/edition) is in. */
  listOf(album: Album): ListName | null
  /** 1-based position in the ranking, or null if the album isn't ranked. */
  rankOf(album: Album): number | null
  /**
   * Add (or move) an album into a list, at `index` (0-based) or at the end. Resolves to an error
   * message, or null on success. With `quiet`, a failure isn't shown in the page's error banner
   * (the caller shows it).
   */
  addTo(album: Album, list: ListName, index?: number, opts?: { quiet?: boolean }): Promise<string | null>
  remove(album: Album): Promise<string | null>
  /** Move an entry within its list to the given index. */
  reorder(list: ListName, from: number, to: number): Promise<string | null>
}

interface Data {
  rankings: Ranking[]
  entries: Entry[]
}

const Ctx = createContext<AlbumsApi | null>(null)

const CURRENT_KEY = 'lp-sortr:current-ranking'

const byPosition = (a: Entry, b: Entry) => a.position - b.position
const sameEntry = (a: Entry, b: Entry) => a.rankingId === b.rankingId && a.id === b.id
const entryKey = (e: Entry) => `${e.rankingId}/${e.id}`
const byCreated = (a: Ranking, b: Ranking) => a.createdAt.localeCompare(b.createdAt)

/** What changed between two states, as the steps that put the old state back. */
function inverse(prev: Data, next: Data) {
  const before = new Map(prev.entries.map((e) => [entryKey(e), e]))
  const after = new Map(next.entries.map((e) => [entryKey(e), e]))
  const beforeR = new Map(prev.rankings.map((r) => [r.id, r]))
  const afterR = new Map(next.rankings.map((r) => [r.id, r]))
  return {
    /** Removed or changed: save the old version again. */
    restore: [...before].filter(([k, e]) => after.get(k) !== e).map(([, e]) => e),
    /** Added: remove it. */
    drop: [...after].filter(([k]) => !before.has(k)).map(([, e]) => e),
    restoreRankings: prev.rankings.filter((r) => afterR.get(r.id) !== r),
    dropRankings: next.rankings.filter((r) => !beforeR.has(r.id)),
  }
}

/** Fractional position that puts an item at `index` among `items` (sorted, without the item). */
function positionAt(items: Entry[], index: number) {
  const before = items[index - 1]?.position
  const after = items[index]?.position
  if (before === undefined) return (after ?? 1) - 1
  if (after === undefined) return before + 1
  return (before + after) / 2
}

export function AlbumsProvider({ store, children }: { store: AlbumStore; children: ReactNode }) {
  const [data, setData] = useState<Data>({ rankings: [], entries: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(() => localStorage.getItem(CURRENT_KEY))
  const [highlight, setHighlightState] = useState<{ id: string; key: number } | null>(null)
  const toast = useToast()
  const navigate = useNavigate()

  const setHighlight = useCallback((id: string) => setHighlightState((h) => ({ id, key: (h?.key ?? 0) + 1 })), [])
  // The glow is a moment, not a state: forget it once it has played.
  useEffect(() => {
    if (!highlight) return
    const t = setTimeout(() => setHighlightState(null), 3000)
    return () => clearTimeout(t)
  }, [highlight])

  useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([store.loadRankings(), store.load()])
      .then(async ([rankings, entries]) => {
        if (!alive) return
        // Everyone has at least one ranking.
        if (!rankings.length) {
          const first = newRanking(DEFAULT_RANKING_NAME)
          await store.saveRanking(first)
          rankings = [first]
        }
        if (alive) setData({ rankings, entries })
      })
      .catch((e) => alive && setError(friendlyError(e, 'load your lists')))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [store])

  const current = data.rankings.find((r) => r.id === selectedId) ?? data.rankings[0] ?? null
  const currentId = current?.id ?? null

  useEffect(() => {
    if (currentId) localStorage.setItem(CURRENT_KEY, currentId)
  }, [currentId])

  const dataRef = useRef(data)
  dataRef.current = data

  const scoped = useMemo(() => data.entries.filter((e) => e.rankingId === currentId), [data.entries, currentId])

  // Swap slow MusicBrainz covers for iTunes ones in the background (not for unsaved changes).
  const applyUpgrade = useCallback(
    (id: string, patch: Pick<Entry, 'itunesId' | 'cover'>) => {
      const matches = dataRef.current.entries.filter((e) => e.id === id)
      if (!matches.length) return
      setData((prev) => ({ ...prev, entries: prev.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
      for (const m of matches) {
        store.save({ ...m, ...patch }).catch(() => {
          /* kept in memory; retried next visit */
        })
      }
    },
    [store],
  )
  useCoverUpgrade(loading ? [] : data.entries, applyUpgrade)

  // Optimistic update: change local state first, roll back on failure. Resolves to an error message or null.
  const commit = useCallback(
    async (next: Data, op: () => Promise<void>, opts: { quiet?: boolean; toast?: (undo: () => void) => ToastInput } = {}) => {
      const prev = dataRef.current
      dataRef.current = next
      setData(next)
      setError(null)
      try {
        await op()
      } catch (e) {
        dataRef.current = prev
        setData(prev)
        const message = friendlyError(e, 'save that change')
        if (!opts.quiet) setError(message)
        return message
      }
      if (opts.toast) toast.show(opts.toast(() => undo(prev, next)))
      return null
    },
    // `undo` is declared below; it only runs later, from a toast.
    [toast],
  )

  /** Put back what one change did, on top of whatever has happened since. */
  const undo = useCallback(
    (prev: Data, next: Data) => {
      const { restore, drop, restoreRankings, dropRankings } = inverse(prev, next)
      const cur = dataRef.current
      const touched = new Set([...restore, ...drop].map(entryKey))
      const touchedR = new Set([...restoreRankings, ...dropRankings].map((r) => r.id))
      const restored: Data = {
        rankings: [...cur.rankings.filter((r) => !touchedR.has(r.id)), ...restoreRankings].sort(byCreated),
        entries: [...cur.entries.filter((e) => !touched.has(entryKey(e))), ...restore],
      }
      // A deleted list comes back selected.
      if (restoreRankings.length && !next.rankings.some((r) => r.id === restoreRankings[0].id)) {
        setSelectedId(restoreRankings[0].id)
      }
      const moved = restore.find((e) => e.list === 'ranked')
      if (moved) setHighlight(moved.id)
      return commit(restored, async () => {
        for (const r of restoreRankings) await store.saveRanking(r)
        await Promise.all([...restore.map((e) => store.save(e)), ...drop.map((e) => store.remove(e.rankingId, e.id))])
        for (const r of dropRankings) await store.deleteRanking(r.id)
      })
    },
    [commit, store, setHighlight],
  )

  const api = useMemo<AlbumsApi>(() => {
    const { rankings, entries } = data
    const sorted = (list: ListName) => scoped.filter((e) => e.list === list).sort(byPosition)
    const ranked = sorted('ranked')
    const shortlist = sorted('shortlist')
    // Match by id, by either source id, then fuzzily — prevents saving one album twice in a ranking.
    const find = (a: Album) =>
      scoped.find((e) => e.id === a.id) ??
      scoped.find((e) => (a.itunesId && e.itunesId === a.itunesId) || (a.mbid && e.mbid === a.mbid)) ??
      scoped.find((e) => sameAlbum(e, a))
    const withEntries = (next: Entry[]): Data => ({ rankings, entries: next })

    return {
      loading,
      error,
      rankings,
      current,
      selectRanking: setSelectedId,
      createRanking(name) {
        const r = newRanking(name.trim())
        setSelectedId(r.id)
        return commit({ rankings: [...rankings, r], entries }, () => store.saveRanking(r)).then(() => {})
      },
      renameRanking(id, name) {
        const r = rankings.find((x) => x.id === id)
        if (!r) return Promise.resolve()
        const renamed = { ...r, name: name.trim() }
        return commit(
          { rankings: rankings.map((x) => (x.id === id ? renamed : x)), entries },
          () => store.saveRanking(renamed),
        ).then(() => {})
      },
      deleteRanking(id) {
        const r = rankings.find((x) => x.id === id)
        if (!r || rankings.length <= 1) return Promise.resolve()
        if (id === currentId) setSelectedId(rankings.find((x) => x.id !== id)!.id)
        return commit(
          { rankings: rankings.filter((x) => x.id !== id), entries: entries.filter((e) => e.rankingId !== id) },
          () => store.deleteRanking(id),
          { toast: (undo) => ({ message: <>Deleted “{r.name}”</>, actions: [{ label: 'Undo', onClick: undo }] }) },
        ).then(() => {})
      },
      countsFor(id) {
        const own = entries.filter((e) => e.rankingId === id)
        return { ranked: own.filter((e) => e.list === 'ranked').length, shortlist: own.filter((e) => e.list === 'shortlist').length }
      },

      ranked,
      shortlist,
      highlight,
      listOf: (album) => find(album)?.list ?? null,
      rankOf(album) {
        const e = find(album)
        return e?.list === 'ranked' ? ranked.indexOf(e) + 1 : null
      },
      addTo(album, list, index, opts = {}) {
        if (!currentId) return Promise.resolve(null)
        const existing = find(album)
        const target = (list === 'ranked' ? ranked : shortlist).filter((e) => e.id !== existing?.id)
        const at = index === undefined ? target.length : Math.max(0, Math.min(index, target.length))
        // Moving keeps the saved entry (and its id); fill in a source id it was missing.
        const fields: Album = existing
          ? { ...existing, itunesId: existing.itunesId ?? album.itunesId, mbid: existing.mbid ?? album.mbid }
          : album
        const entry: Entry = { ...fields, rankingId: currentId, list, position: positionAt(target, at) }
        const wasRanked = existing?.list === 'ranked'
        const message =
          list === 'ranked' ? (
            <>
              <strong className="font-semibold">{entry.title}</strong> {wasRanked ? 'moved to' : 'ranked'}{' '}
              <span className="tabular-nums">
                #{at + 1} of {target.length + 1}
              </span>
              {rankings.length > 1 && current && <> in {current.name}</>}
            </>
          ) : (
            <>
              <strong className="font-semibold">{entry.title}</strong> added to your shortlist
              {rankings.length > 1 && current && <> for {current.name}</>}
            </>
          )
        return commit(withEntries([...entries.filter((e) => !sameEntry(e, entry)), entry]), () => store.save(entry), {
          quiet: opts.quiet,
          toast: (undo) => ({
            message,
            actions: [
              ...(list === 'ranked' ? [{ label: 'View', onClick: () => (navigate('/ranking'), setHighlight(entry.id)) }] : []),
              { label: 'Undo', onClick: undo },
            ],
          }),
        }).then((err) => {
          if (!err && list === 'ranked') setHighlight(entry.id)
          return err
        })
      },
      remove(album) {
        const existing = find(album)
        if (!existing) return Promise.resolve(null)
        return commit(withEntries(entries.filter((e) => !sameEntry(e, existing))), () => store.remove(existing.rankingId, existing.id), {
          toast: (undo) => ({
            message: (
              <>
                Removed <strong className="font-semibold">{existing.title}</strong> from your{' '}
                {existing.list === 'ranked' ? 'ranking' : 'shortlist'}
              </>
            ),
            actions: [{ label: 'Undo', onClick: undo }],
          }),
        })
      },
      reorder(list, from, to) {
        const items = list === 'ranked' ? ranked : shortlist
        if (from === to || !items[from]) return Promise.resolve(null)
        // Fractional positioning: only the moved row changes.
        const moved = { ...items[from], position: positionAt(items.filter((_, i) => i !== from), to) }
        return commit(withEntries(entries.map((e) => (sameEntry(e, moved) ? moved : e))), () => store.save(moved), {
          toast: (undo) => ({
            message: (
              <>
                <strong className="font-semibold">{moved.title}</strong> moved to <span className="tabular-nums">#{to + 1}</span>
              </>
            ),
            actions: [{ label: 'Undo', onClick: undo }],
          }),
        })
      },
    }
  }, [data, scoped, current, currentId, loading, error, commit, store, highlight, navigate, setHighlight])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useAlbums() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAlbums outside AlbumsProvider')
  return ctx
}
