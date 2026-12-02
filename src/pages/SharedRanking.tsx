import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AlbumMeta from '../components/AlbumMeta'
import Cover from '../components/Cover'
import { fetchSharedRanking } from '../data/shares'
import type { Album, SharedRanking as Shared } from '../data/types'

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error'; message: string } | { status: 'ok'; share: Shared }

/** Public, read-only view of a shared ranking snapshot. */
export default function SharedRanking() {
  const { id = '' } = useParams()
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    setState({ status: 'loading' })
    fetchSharedRanking(id)
      .then((share) => alive && setState(share ? { status: 'ok', share } : { status: 'missing' }))
      .catch((e) => alive && setState({ status: 'error', message: e instanceof Error ? e.message : String(e) }))
    return () => {
      alive = false
    }
  }, [id])

  useEffect(() => {
    if (state.status === 'ok') document.title = `${state.share.title} · LP Sortr`
    return () => {
      document.title = 'LP Sortr'
    }
  }, [state])

  return (
    <>
      <header className="border-b border-line bg-bg/85">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-3">
          <Link to="/" className="font-display text-2xl font-semibold leading-none hover:text-lime">
            LP Sortr
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
        {state.status === 'loading' && <p className="py-16 text-center text-muted">Loading…</p>}
        {state.status === 'missing' && (
          <p className="py-16 text-center text-muted">
            This shared ranking doesn't exist, or its owner has unshared it.
          </p>
        )}
        {state.status === 'error' && <p className="py-16 text-center text-muted">Couldn't load this ranking: {state.message}</p>}
        {state.status === 'ok' && <SharedList share={state.share} />}
      </main>
    </>
  )
}

function SharedList({ share }: { share: Shared }) {
  const whole = share.rangeFrom === 1 && share.rangeTo === share.total
  const date = new Date(share.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

  return (
    <div>
      <h1 className="mb-1 break-words font-display text-3xl font-semibold">{share.title}</h1>
      <p className="mb-6 text-sm text-muted">
        {whole ? `${share.total} album${share.total === 1 ? '' : 's'}` : `#${share.rangeFrom}–${share.rangeTo} of ${share.total}`} · shared {date}
      </p>
      <ol className="flex flex-col gap-2">
        {share.items.map((item) => {
          const album: Album = { ...item, id: `${item.rank}` }
          return (
            <li key={item.rank} className="flex items-center gap-3 rounded-xl bg-surface p-2 pr-3 shadow-sm ring-1 ring-line">
              <span className={`w-8 text-right text-lg font-semibold tabular-nums ${item.rank <= 3 ? 'text-lime' : 'text-faint'}`}>
                {item.rank}
              </span>
              <Cover src={item.cover} alt={item.title} size="sm" eager={item.rank - share.rangeFrom < 12} className="size-14 shrink-0" />
              <AlbumMeta album={album} />
            </li>
          )
        })}
      </ol>
      <p className="mt-10 text-center text-sm text-muted">
        Made with <Link to="/" className="text-lime underline">LP Sortr</Link>. Rank your own albums.
      </p>
    </div>
  )
}
