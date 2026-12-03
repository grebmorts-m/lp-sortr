import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AlbumDrawer from '../components/AlbumDrawer'
import AlbumMeta from '../components/AlbumMeta'
import Cover from '../components/Cover'
import { SkeletonRows } from '../components/Skeleton'
import { friendlyError } from '../data/errors'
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
      .catch((e) => alive && setState({ status: 'error', message: friendlyError(e, 'load this ranking') }))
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
        {state.status === 'loading' && (
          <>
            <div className="mb-2 h-9 w-2/3 animate-pulse rounded-lg bg-surface" />
            <div className="mb-6 h-4 w-40 animate-pulse rounded bg-surface" />
            <SkeletonRows count={8} label="Loading shared ranking" />
          </>
        )}
        {state.status === 'missing' && (
          <p className="py-16 text-center text-muted">
            This shared ranking doesn't exist, or its owner has unshared it.
          </p>
        )}
        {state.status === 'error' && (
          <div className="py-16 text-center text-muted">
            <p>{state.message}</p>
            <button type="button" className="btn btn-ghost mt-3 ring-1 ring-line" onClick={() => location.reload()}>
              Try again
            </button>
          </div>
        )}
        {state.status === 'ok' && <SharedList share={state.share} />}
      </main>
    </>
  )
}

const TOP = 3

function SharedList({ share }: { share: Shared }) {
  const whole = share.rangeFrom === 1 && share.rangeTo === share.total
  const date = new Date(share.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  const [selected, setSelected] = useState<Album | null>(null)
  const closeDrawer = useCallback(() => setSelected(null), [])

  return (
    <div>
      <h1 className="mb-1 break-words font-display text-3xl font-semibold">{share.title}</h1>
      <p className="mb-6 text-sm text-muted">
        {whole ? `${share.total} album${share.total === 1 ? '' : 's'}` : `#${share.rangeFrom}–${share.rangeTo} of ${share.total}`} · shared {date}
      </p>
      <ol className="flex flex-col gap-2">
        {share.items.map((item, i) => {
          const album: Album = { ...item, id: `shared-${item.rank}` }
          const top = item.rank <= TOP
          const lastTop = top && share.items[i + 1] && share.items[i + 1].rank > TOP
          return (
            <li key={item.rank} className={lastTop ? 'mb-3' : ''}>
              <button
                type="button"
                onClick={() => setSelected(album)}
                aria-label={`Rank ${item.rank}: ${item.title} by ${item.artist}. Album info`}
                className="flex w-full items-center gap-3 rounded-xl bg-surface p-2 pr-3 text-left ring-1 ring-line transition hover:bg-surface-2/60 focus-visible:outline-2 focus-visible:outline-lime"
              >
                <span
                  className={`shrink-0 text-right font-semibold tabular-nums ${top ? 'w-10 text-2xl text-lime' : 'w-10 text-lg text-muted'}`}
                >
                  {item.rank}
                </span>
                <Cover
                  src={item.cover}
                  alt=""
                  size="sm"
                  eager={item.rank - share.rangeFrom < 12}
                  className={`shrink-0 ${top ? 'size-[4.5rem]' : 'size-14'}`}
                />
                <AlbumMeta album={album} wrap size={top ? 'lg' : 'md'} />
              </button>
            </li>
          )
        })}
      </ol>
      <StartYourOwn />
      <AlbumDrawer album={selected} onClose={closeDrawer} readOnly />
    </div>
  )
}

/** The friend's next step: straight into the app, no account needed. */
function StartYourOwn() {
  const { state, tryAsGuest } = useAuth()
  const navigate = useNavigate()
  const signedIn = state.status === 'member' || state.status === 'guest'
  return (
    <div className="mt-10 flex flex-col items-center gap-2 border-t border-line pt-8 text-center">
      <p className="text-muted">Keep your own ranking of the albums you've heard.</p>
      <button
        type="button"
        className="btn btn-quiet min-h-10 px-4"
        onClick={() => {
          if (!signedIn) tryAsGuest()
          navigate('/')
        }}
      >
        {signedIn ? 'Open LP Sortr' : 'Start your own ranking'}
      </button>
      {!signedIn && <p className="text-xs text-muted">No account needed. You can make one later.</p>}
    </div>
  )
}
