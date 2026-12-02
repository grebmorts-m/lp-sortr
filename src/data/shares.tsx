import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Entry, OwnShare, Ranking, SharedItem, SharedRanking } from './types'

const TABLE = 'shared_rankings'
const COLUMNS = 'id, ranking_id, title, range_from, range_to, total, items, created_at'

interface Row {
  id: string
  ranking_id?: string
  title: string
  range_from: number
  range_to: number
  total: number
  items: SharedItem[]
  created_at: string
}

const fromRow = (r: Row): SharedRanking => ({
  id: r.id,
  title: r.title,
  rangeFrom: r.range_from,
  rangeTo: r.range_to,
  total: r.total,
  items: r.items,
  createdAt: r.created_at,
})

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/** 12 random base62 characters (~71 bits): unguessable, short enough for a URL. */
function randomId() {
  const out: string[] = []
  while (out.length < 12) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      // 248 = 4 × 62: reject higher bytes so every character is equally likely.
      if (b < 248 && out.length < 12) out.push(ALPHABET[b % 62])
    }
  }
  return out.join('')
}

export function shareUrl(id: string) {
  return `${location.origin}${import.meta.env.BASE_URL}#/shared/${id}`
}

/**
 * Share a link: the native share sheet on phones, otherwise copy to the clipboard.
 * Resolves to what happened, so the button can say "Copied".
 */
export async function copyOrShare(url: string, title: string): Promise<'shared' | 'copied' | 'cancelled'> {
  const touch = matchMedia('(pointer: coarse)').matches
  if (touch && navigator.share) {
    try {
      await navigator.share({ title, url })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
      // Share sheet unavailable: fall back to copying.
    }
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}

/** Anyone can read a share by id (no login needed). Null if it doesn't exist. */
export async function fetchSharedRanking(id: string): Promise<SharedRanking | null> {
  if (!supabase) throw new Error('Sharing is not configured on this deployment.')
  const { data, error } = await supabase.rpc('get_shared_ranking', { share_id: id })
  if (error) throw error
  const row = (data as Row[] | null)?.[0]
  return row ? fromRow(row) : null
}

export interface NewShare {
  ranking: Ranking
  title: string
  /** 1-based, inclusive. */
  from: number
  to: number
  /** The ranking, in order. */
  ranked: Entry[]
}

interface SharesApi {
  /** False for guests: sharing needs an account. */
  enabled: boolean
  sharesFor(rankingId: string): OwnShare[]
  create(share: NewShare): Promise<OwnShare>
  remove(id: string): Promise<void>
}

const disabled: SharesApi = {
  enabled: false,
  sharesFor: () => [],
  create: () => Promise.reject(new Error('Sign in to share rankings.')),
  remove: () => Promise.resolve(),
}

const Ctx = createContext<SharesApi>(disabled)

/** The signed-in member's shares. Pass `client` only for members. */
export function SharesProvider({ client, children }: { client: SupabaseClient | null; children: ReactNode }) {
  const [shares, setShares] = useState<OwnShare[]>([])

  useEffect(() => {
    if (!client) return
    let alive = true
    client
      .from(TABLE)
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!alive) return
        if (error) console.warn('Could not load shared rankings:', error.message)
        else setShares((data as Row[]).map((r) => ({ ...fromRow(r), rankingId: r.ranking_id! })))
      })
    return () => {
      alive = false
    }
  }, [client])

  const create = useCallback(
    async ({ ranking, title, from, to, ranked }: NewShare) => {
      if (!client) throw new Error('Sign in to share rankings.')
      const items: SharedItem[] = ranked.slice(from - 1, to).map((e, i) => ({
        rank: from + i,
        title: e.title,
        artist: e.artist,
        year: e.year,
        cover: e.cover,
        kind: e.kind,
        itunesId: e.itunesId,
        mbid: e.mbid,
      }))
      const row = {
        id: randomId(),
        ranking_id: ranking.id,
        title: title.trim(),
        range_from: from,
        range_to: to,
        total: ranked.length,
        items,
      }
      const { data, error } = await client.from(TABLE).insert(row).select(COLUMNS).single()
      if (error) throw error
      const share = { ...fromRow(data as Row), rankingId: ranking.id }
      setShares((prev) => [share, ...prev])
      return share
    },
    [client],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!client) return
      let removed: OwnShare | undefined
      setShares((prev) => {
        removed = prev.find((s) => s.id === id)
        return prev.filter((s) => s.id !== id)
      })
      const { error } = await client.from(TABLE).delete().eq('id', id)
      if (error) {
        // Put it back.
        if (removed) setShares((prev) => [removed!, ...prev].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
        throw error
      }
    },
    [client],
  )

  const api = useMemo<SharesApi>(
    () =>
      client
        ? { enabled: true, sharesFor: (rankingId) => shares.filter((s) => s.rankingId === rankingId), create, remove }
        : disabled,
    [client, shares, create, remove],
  )

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useShares() {
  return useContext(Ctx)
}
