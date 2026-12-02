import type { SupabaseClient } from '@supabase/supabase-js'
import type { AlbumStore, Entry, Ranking } from './types'

const TABLE = 'albums_entries'
const RANKINGS = 'rankings'
const COLUMNS = 'ranking_id, album_id, itunes_id, mbid, list, title, artist, year, cover_url, kind, position'

interface Row {
  ranking_id: string
  album_id: string
  itunes_id: number | null
  mbid: string | null
  list: Entry['list']
  title: string
  artist: string
  year: number | null
  cover_url: string
  kind: Entry['kind']
  position: number
}

interface RankingRow {
  id: string
  name: string
  created_at: string
}

const toRow = (e: Entry): Row => ({
  ranking_id: e.rankingId,
  album_id: e.id,
  itunes_id: e.itunesId,
  mbid: e.mbid,
  list: e.list,
  title: e.title,
  artist: e.artist,
  year: e.year,
  cover_url: e.cover,
  kind: e.kind,
  position: e.position,
})

const fromRow = (r: Row): Entry => ({
  rankingId: r.ranking_id,
  id: r.album_id,
  itunesId: r.itunes_id,
  mbid: r.mbid,
  list: r.list,
  title: r.title,
  artist: r.artist,
  year: r.year,
  cover: r.cover_url,
  kind: r.kind,
  position: r.position,
})

const toRankingRow = (r: Ranking): RankingRow => ({ id: r.id, name: r.name, created_at: r.createdAt })
const fromRankingRow = (r: RankingRow): Ranking => ({ id: r.id, name: r.name, createdAt: r.created_at })

export function createSupabaseStore(sb: SupabaseClient): AlbumStore {
  return {
    async loadRankings() {
      const { data, error } = await sb.from(RANKINGS).select('id, name, created_at').order('created_at')
      if (error) throw error
      return (data as RankingRow[]).map(fromRankingRow)
    },
    async saveRanking(ranking) {
      // user_id defaults to auth.uid() in the database.
      const { error } = await sb.from(RANKINGS).upsert(toRankingRow(ranking))
      if (error) throw error
    },
    async deleteRanking(id) {
      // Entries go with it (on delete cascade).
      const { error } = await sb.from(RANKINGS).delete().eq('id', id)
      if (error) throw error
    },
    async load() {
      const { data, error } = await sb.from(TABLE).select(COLUMNS)
      if (error) throw error
      return (data as Row[]).map(fromRow)
    },
    async save(entry) {
      const { error } = await sb.from(TABLE).upsert(toRow(entry), { onConflict: 'ranking_id,album_id' })
      if (error) throw error
    },
    async remove(rankingId, albumId) {
      const { error } = await sb.from(TABLE).delete().eq('ranking_id', rankingId).eq('album_id', albumId)
      if (error) throw error
    },
  }
}

/** Copy guest rankings and their entries into a freshly created account. */
export async function importGuestData(sb: SupabaseClient, rankings: Ranking[], entries: Entry[]) {
  if (rankings.length) {
    const { error } = await sb.from(RANKINGS).upsert(rankings.map(toRankingRow), { ignoreDuplicates: true })
    if (error) throw error
  }
  if (entries.length) {
    const { error } = await sb
      .from(TABLE)
      .upsert(entries.map(toRow), { onConflict: 'ranking_id,album_id', ignoreDuplicates: true })
    if (error) throw error
  }
}
