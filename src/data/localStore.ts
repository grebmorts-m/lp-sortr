import { coverUrl } from './musicbrainz'
import type { AlbumStore, Entry, Ranking } from './types'

export const GUEST_KEY = 'lp-sortr:guest-entries'
const RANKINGS_KEY = 'lp-sortr:guest-rankings'

export const DEFAULT_RANKING_NAME = 'My ranking'

export function newRanking(name: string): Ranking {
  return { id: crypto.randomUUID(), name, createdAt: new Date().toISOString() }
}

/** Entries saved before multi-source support only had an `mbid`. */
function migrate(e: Partial<Entry> & { mbid?: string | null }): Entry {
  if (e.id) return e as Entry
  return {
    ...(e as Entry),
    id: `mb:${e.mbid}`,
    itunesId: null,
    mbid: e.mbid ?? null,
    cover: coverUrl(e.mbid!),
    kind: 'album',
  }
}

function readJson(key: string): unknown[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full or blocked: keep working in memory
  }
}

/**
 * Reads rankings and entries together. Entries saved before multiple rankings existed
 * have no `rankingId`: they're moved into a default ranking (created if needed).
 */
function read(): { rankings: Ranking[]; entries: Entry[] } {
  const rankings = readJson(RANKINGS_KEY) as Ranking[]
  let entries = (readJson(GUEST_KEY) as Partial<Entry>[]).map(migrate)
  if (entries.some((e) => !e.rankingId)) {
    if (!rankings.length) rankings.push(newRanking(DEFAULT_RANKING_NAME))
    const fallback = rankings[0].id
    entries = entries.map((e) => (e.rankingId ? e : { ...e, rankingId: fallback }))
    writeJson(RANKINGS_KEY, rankings)
    writeJson(GUEST_KEY, entries)
  }
  return { rankings, entries }
}

const same = (e: Entry, rankingId: string, albumId: string) => e.rankingId === rankingId && e.id === albumId

export const localStore: AlbumStore = {
  async loadRankings() {
    return read().rankings
  },
  async saveRanking(ranking) {
    const { rankings } = read()
    const i = rankings.findIndex((r) => r.id === ranking.id)
    writeJson(RANKINGS_KEY, i === -1 ? [...rankings, ranking] : rankings.map((r) => (r.id === ranking.id ? ranking : r)))
  },
  async deleteRanking(id) {
    const { rankings, entries } = read()
    writeJson(GUEST_KEY, entries.filter((e) => e.rankingId !== id))
    writeJson(RANKINGS_KEY, rankings.filter((r) => r.id !== id))
  },
  async load() {
    return read().entries
  },
  async save(entry) {
    writeJson(GUEST_KEY, [...read().entries.filter((e) => !same(e, entry.rankingId, entry.id)), entry])
  },
  async remove(rankingId, albumId) {
    writeJson(GUEST_KEY, read().entries.filter((e) => !same(e, rankingId, albumId)))
  },
}

/** Everything collected while trying the app out, for importing into a new account. */
export function readGuestData() {
  return read()
}

export function clearGuestData() {
  localStorage.removeItem(GUEST_KEY)
  localStorage.removeItem(RANKINGS_KEY)
}
