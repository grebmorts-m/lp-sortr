import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useCoverUpgrade } from './coverUpgrade'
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

  ranked: Entry[]
  shortlist: Entry[]
  /** Which list the album (or the same album from another source/edition) is in. */
  listOf(album: Album): ListName | null
  /** 1-based position in the ranking, or null if the album isn't ranked. */
  rankOf(album: Album): number | null
  /** Add (or move) an album into a list, at `index` (0-based) or at the end. */
  addTo(album: Album, list: ListName, index?: number): Promise<void>
  remove(album: Album): Promise<void>
  /** Move an entry within its list to the given index. */
  reorder(list: ListName, from: number, to: number): Promise<void>
}

interface Data {
  rankings: Ranking[]
  entries: Entry[]
}

const Ctx = createContext<AlbumsApi | null>(null)

const CURRENT_KEY = 'lp-sortr:current-ranking'

const byPosition = (a: Entry, b: Entry) => a.position - b.position
const sameEntry = (a: Entry, b: Entry) => a.rankingId === b.rankingId && a.id === b.id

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
      .catch((e) => alive && setError(String(e.message ?? e)))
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

  // Optimistic update: change local state first, roll back on failure.
  const commit = useCallback(
    async (next: Data, op: () => Promise<void>) => {
      const prev = data
      setData(next)
      setError(null)
      try {
        await op()
      } catch (e) {
        setData(prev)
        setError(e instanceof Error ? e.message : String(e))
      }
    },
    [data],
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
        return commit({ rankings: [...rankings, r], entries }, () => store.saveRanking(r))
      },
      renameRanking(id, name) {
        const r = rankings.find((x) => x.id === id)
        if (!r) return Promise.resolve()
        const renamed = { ...r, name: name.trim() }
        return commit(
          { rankings: rankings.map((x) => (x.id === id ? renamed : x)), entries },
          () => store.saveRanking(renamed),
        )
      },
      deleteRanking(id) {
        if (rankings.length <= 1) return Promise.resolve()
        if (id === currentId) setSelectedId(rankings.find((r) => r.id !== id)!.id)
        return commit(
          { rankings: rankings.filter((r) => r.id !== id), entries: entries.filter((e) => e.rankingId !== id) },
          () => store.deleteRanking(id),
        )
      },

      ranked,
      shortlist,
      listOf: (album) => find(album)?.list ?? null,
      rankOf(album) {
        const e = find(album)
        return e?.list === 'ranked' ? ranked.indexOf(e) + 1 : null
      },
      addTo(album, list, index) {
        if (!currentId) return Promise.resolve()
        const existing = find(album)
        const target = (list === 'ranked' ? ranked : shortlist).filter((e) => e.id !== existing?.id)
        const at = index === undefined ? target.length : Math.max(0, Math.min(index, target.length))
        // Moving keeps the saved entry (and its id); fill in a source id it was missing.
        const fields: Album = existing
          ? { ...existing, itunesId: existing.itunesId ?? album.itunesId, mbid: existing.mbid ?? album.mbid }
          : album
        const entry: Entry = { ...fields, rankingId: currentId, list, position: positionAt(target, at) }
        return commit(withEntries([...entries.filter((e) => !sameEntry(e, entry)), entry]), () => store.save(entry))
      },
      remove(album) {
        const existing = find(album)
        if (!existing) return Promise.resolve()
        return commit(withEntries(entries.filter((e) => !sameEntry(e, existing))), () =>
          store.remove(existing.rankingId, existing.id),
        )
      },
      reorder(list, from, to) {
        const items = list === 'ranked' ? ranked : shortlist
        if (from === to || !items[from]) return Promise.resolve()
        // Fractional positioning: only the moved row changes.
        const moved = { ...items[from], position: positionAt(items.filter((_, i) => i !== from), to) }
        return commit(
          withEntries(entries.map((e) => (sameEntry(e, moved) ? moved : e))),
          () => store.save(moved),
        )
      },
    }
  }, [data, scoped, current, currentId, loading, error, commit, store])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useAlbums() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAlbums outside AlbumsProvider')
  return ctx
}
