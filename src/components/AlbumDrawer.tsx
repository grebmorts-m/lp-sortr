import { useEffect, useId, useRef, useState } from 'react'
import { formatDuration, getAlbumDetails } from '../data/musicbrainz'
import { getItunesDetails } from '../data/itunes'
import { friendlyError } from '../data/errors'
import type { Album, AlbumDetails } from '../data/types'
import Cover from './Cover'
import ErrorBanner from './ErrorBanner'
import Icon from './Icon'
import ListButtons from './ListButtons'
import { useAlbums } from '../data/AlbumsContext'
import { useRankDialog } from './RankDialog'

type Load = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ok'; details: AlbumDetails }

const SLIDE_MS = 200

/**
 * Album details in a sheet: from the bottom on phones, from the right on wider screens. A native
 * modal dialog, so focus stays inside and returns to where it was on close. `readOnly` (shared
 * pages) leaves out the list actions.
 */
export default function AlbumDrawer({
  album,
  onClose,
  readOnly = false,
}: {
  album: Album | null
  onClose: () => void
  readOnly?: boolean
}) {
  // Keep showing the last album while the close animation runs.
  const [shown, setShown] = useState<Album | null>(album)
  const [visible, setVisible] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (album) {
      setShown(album)
      if (d && !d.open) d.showModal()
      const raf = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(raf)
    }
    setVisible(false)
    const t = setTimeout(() => {
      d?.close()
      setShown(null)
    }, SLIDE_MS)
    return () => clearTimeout(t)
  }, [album])

  // The page behind shouldn't scroll while the sheet is up.
  useEffect(() => {
    if (!album) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [album])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Esc: slide out first, then close.
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      // Clicks on the dialog element itself (not its content) are backdrop clicks.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-surface p-0 text-fg shadow-2xl ring-1 ring-line transition-transform duration-200 ease-out backdrop:bg-bg/50
        sm:inset-y-0 sm:left-auto sm:right-0 sm:h-dvh sm:max-h-none sm:max-w-md sm:rounded-none
        ${visible ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-x-full sm:translate-y-0'}`}
    >
      {shown && (
        <div className="flex h-full max-h-[85dvh] flex-col sm:max-h-none">
          <div className="flex items-center justify-between border-b border-line py-1 pl-4 pr-1.5">
            <span className="text-sm font-medium text-muted">Album info</span>
            <button className="btn btn-ghost size-10 p-0" onClick={onClose} aria-label="Close" autoFocus>
              <Icon name="close" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
            <DrawerBody key={shown.id} album={shown} titleId={titleId} />
          </div>
          {!readOnly && <DrawerActions album={shown} onClose={onClose} />}
        </div>
      )}
    </dialog>
  )
}

/** Where the album is in your lists, and what you can do with it from here. */
function DrawerActions({ album, onClose }: { album: Album; onClose: () => void }) {
  const { listOf, rankOf, ranked, remove } = useAlbums()
  const { openRank } = useRankDialog()
  const list = listOf(album)
  const rank = rankOf(album)

  return (
    <div className="flex items-center gap-2 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {list === null ? (
        <ListButtons album={album} className="flex-1" />
      ) : (
        <>
          <p className="min-w-0 flex-1 truncate text-sm text-muted">
            {list === 'ranked' ? (
              <>
                Ranked{' '}
                <span className={`font-semibold tabular-nums ${rank && rank <= 3 ? 'text-lime' : 'text-fg'}`}>#{rank}</span> of{' '}
                <span className="tabular-nums">{ranked.length}</span>
              </>
            ) : (
              'On your shortlist'
            )}
          </p>
          <button className={`btn ${list === 'ranked' ? 'btn-quiet' : 'btn-primary'} min-h-9`} onClick={() => openRank(album)}>
            {list === 'ranked' ? 'Move…' : 'Rank it'}
          </button>
          <button
            className="btn btn-ghost min-h-9 hover:text-red-300"
            onClick={() => {
              // The toast offers Undo, so no confirmation step.
              remove(album)
              onClose()
            }}
            title={`Remove from your ${list === 'ranked' ? 'ranking' : 'shortlist'}`}
          >
            <Icon name="trash" />
            Remove
          </button>
        </>
      )}
    </div>
  )
}

function DrawerBody({ album, titleId }: { album: Album; titleId: string }) {
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setLoad({ status: 'loading' })
    const load = album.itunesId
      ? getItunesDetails(album.itunesId, album.mbid)
      : album.mbid
        ? getAlbumDetails(album.mbid)
        : Promise.reject(new Error('missing'))
    load
      .then((details) => alive && setLoad({ status: 'ok', details }))
      .catch(
        (e) =>
          alive &&
          setLoad({
            status: 'error',
            message: e instanceof Error && e.message === 'missing' ? 'No track list or details for this album.' : friendlyError(e, 'load the details'),
          }),
      )
    return () => {
      alive = false
    }
  }, [album.itunesId, album.mbid, attempt])

  return (
    <>
      <div className="flex gap-4 sm:flex-col">
        <Cover src={album.cover} alt={`Cover of ${album.title}`} size="lg" eager className="w-28 shrink-0 sm:w-full" />
        <div className="min-w-0">
          <h2 id={titleId} className="font-display text-2xl font-semibold leading-tight">{album.title}</h2>
          <p className="mt-0.5 text-muted">
            {album.artist}
            {album.year && <span> · {album.year}</span>}
          </p>
        </div>
      </div>

      <div className="mt-6">
        {load.status === 'loading' && <Skeleton />}
        {load.status === 'error' && (
          <div>
            <ErrorBanner message={load.message} />
            <button className="btn btn-ghost ring-1 ring-line" onClick={() => setAttempt((n) => n + 1)}>
              Retry
            </button>
          </div>
        )}
        {load.status === 'ok' && <Details d={load.details} />}
      </div>

    </>
  )
}

function Details({ d }: { d: AlbumDetails }) {
  const multiDisc = d.discs.length > 1
  return (
    <div className="flex flex-col gap-6">
      {(d.genres.length > 0 || d.label || d.copyright || d.releaseDate) && (
        <div className="flex flex-col gap-3">
          {d.genres.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {d.genres.map((g) => (
                <li key={g} className="rounded-full bg-lime/15 px-2.5 py-0.5 text-xs font-medium text-lime">
                  {g}
                </li>
              ))}
            </ul>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {d.releaseDate && (
              <>
                <dt className="text-muted">Released</dt>
                <dd>{d.releaseDate}</dd>
              </>
            )}
            {d.label && (
              <>
                <dt className="text-muted">Label</dt>
                <dd>{d.label}</dd>
              </>
            )}
            {d.copyright && (
              <>
                <dt className="text-muted">Rights</dt>
                <dd>{d.copyright}</dd>
              </>
            )}
          </dl>
        </div>
      )}

      <section>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Tracks</h3>
        {d.discs.length === 0 ? (
          <p className="text-sm text-muted">No track listing available.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {d.discs.map((disc, i) => (
              <div key={i}>
                {multiDisc && (
                  <div className="mb-1 text-xs font-medium text-muted">
                    Disc {i + 1}
                    {disc.format && ` · ${disc.format}`}
                    {disc.title && ` · ${disc.title}`}
                  </div>
                )}
                <ol className="divide-y divide-line text-sm">
                  {disc.tracks.map((t, j) => (
                    <li key={j} className="flex items-baseline gap-3 py-1.5">
                      <span className="w-6 shrink-0 text-right tabular-nums text-muted">{t.number}</span>
                      <span className="min-w-0 flex-1">{t.title}</span>
                      <span className="shrink-0 tabular-nums text-muted">
                        {t.lengthMs ? formatDuration(t.lengthMs) : '–'}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            {d.totalMs > 0 && (
              <div className="flex justify-between border-t border-line pt-2 text-sm font-medium">
                <span>Total</span>
                <span className="tabular-nums">{formatDuration(d.totalMs)}</span>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {d.links.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lime underline-offset-4 hover:underline">
            {l.label}
            <Icon name="external" className="size-3.5" />
          </a>
        ))}
        {d.musicbrainzUrl && (
          <a href={d.musicbrainzUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lime underline-offset-4 hover:underline">
            View on MusicBrainz
            <Icon name="external" className="size-3.5" />
          </a>
        )}
      </section>
    </div>
  )
}

function Skeleton() {
  return (
    <div role="status" className="animate-pulse space-y-3" aria-label="Loading album details">
      <div className="flex gap-2">
        <div className="h-5 w-20 rounded-full bg-surface-2" />
        <div className="h-5 w-16 rounded-full bg-surface-2" />
      </div>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-4 rounded bg-surface-2" style={{ width: `${60 + ((i * 37) % 40)}%` }} />
      ))}
    </div>
  )
}
