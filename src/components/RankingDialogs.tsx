import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import { useAlbums } from '../data/AlbumsContext'
import { copyOrShare, shareUrl, useShares } from '../data/shares'
import type { OwnShare, Ranking } from '../data/types'
import Icon from './Icon'
import Segmented from './Segmented'
import { friendlyError } from '../data/errors'

type Mode =
  | { kind: 'create' }
  | { kind: 'rename'; ranking: Ranking }
  | { kind: 'delete'; ranking: Ranking }
  | { kind: 'share'; ranking: Ranking }
  | { kind: 'unshare'; share: OwnShare }

interface RankingDialogsApi {
  create(): void
  rename(ranking: Ranking): void
  remove(ranking: Ranking): void
  share(ranking: Ranking): void
  unshare(share: OwnShare): void
}

const Ctx = createContext<RankingDialogsApi | null>(null)

/** Dialogs for creating, renaming and deleting ranking lists. */
export function RankingDialogsProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  const close = () => ref.current?.close()

  useEffect(() => {
    const d = ref.current
    if (mode && d && !d.open) d.showModal()
  }, [mode])

  const api = useMemo<RankingDialogsApi>(
    () => ({
      create: () => setMode({ kind: 'create' }),
      rename: (ranking) => setMode({ kind: 'rename', ranking }),
      remove: (ranking) => setMode({ kind: 'delete', ranking }),
      share: (ranking) => setMode({ kind: 'share', ranking }),
      unshare: (share) => setMode({ kind: 'unshare', share }),
    }),
    [],
  )

  return (
    <Ctx.Provider value={api}>
      {children}
      <dialog
        ref={ref}
        onClose={() => setMode(null)}
        // Clicks on the dialog element itself (not its content) are backdrop clicks.
        onClick={(e) => e.target === e.currentTarget && close()}
        aria-labelledby="ranking-dialog-title"
        className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl bg-surface p-0 text-fg shadow-2xl backdrop:bg-bg/50"
      >
        {mode?.kind === 'delete' ? (
          <DeleteForm ranking={mode.ranking} onDone={close} />
        ) : mode?.kind === 'share' ? (
          <ShareForm key={mode.ranking.id} ranking={mode.ranking} onDone={close} />
        ) : mode?.kind === 'unshare' ? (
          <UnshareForm share={mode.share} onDone={close} />
        ) : mode ? (
          <NameForm key={mode.kind === 'rename' ? mode.ranking.id : 'new'} ranking={mode.kind === 'rename' ? mode.ranking : null} onDone={close} />
        ) : null}
      </dialog>
    </Ctx.Provider>
  )
}

export function useRankingDialogs() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useRankingDialogs outside RankingDialogsProvider')
  return ctx
}

function NameForm({ ranking, onDone }: { ranking: Ranking | null; onDone: () => void }) {
  const { createRanking, renameRanking } = useAlbums()
  const [name, setName] = useState(ranking?.name ?? '')
  const valid = name.trim().length > 0

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        if (ranking) renameRanking(ranking.id, name)
        else createRanking(name)
        onDone()
      }}
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 id="ranking-dialog-title" className="font-medium">
          {ranking ? 'Rename list' : 'New ranking list'}
        </h2>
        <input
          className="input"
          autoFocus
          maxLength={60}
          placeholder="e.g. All-time favourites"
          aria-label="List name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        {!ranking && <p className="text-xs text-muted">Each list has its own ranking and shortlist.</p>}
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className="btn btn-ghost ring-1 ring-line" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={!valid}>
          {ranking ? 'Rename' : 'Create'}
        </button>
      </div>
    </form>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function DeleteForm({ ranking, onDone }: { ranking: Ranking; onDone: () => void }) {
  const { deleteRanking, rankings, countsFor } = useAlbums()
  const shareCount = useShares().sharesFor(ranking.id).length
  const last = rankings.length <= 1
  const counts = countsFor(ranking.id)
  const lost = [
    plural(counts.ranked, 'ranked album'),
    plural(counts.shortlist, 'shortlisted album'),
    ...(shareCount ? [plural(shareCount, 'shared link')] : []),
  ]

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!last) deleteRanking(ranking.id)
        onDone()
      }}
    >
      <div className="flex flex-col gap-2 p-5">
        <h2 id="ranking-dialog-title" className="font-medium">
          Delete “<span className="break-words">{ranking.name}</span>”?
        </h2>
        <p className="text-sm text-muted">
          {last
            ? "This is your only list, so it can't be deleted."
            : `Its ${lost.slice(0, -1).join(', ')} and ${lost.at(-1)} will be deleted. You can undo it for a few seconds afterwards${
                shareCount ? ', but shared links stop working for good' : ''
              }.`}
        </p>
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className="btn btn-ghost ring-1 ring-line" onClick={onDone}>
          {last ? 'OK' : 'Cancel'}
        </button>
        {!last && (
          <button type="submit" className="btn btn-danger">
            Delete list
          </button>
        )}
      </div>
    </form>
  )
}

const BTN_SECONDARY = 'btn btn-ghost ring-1 ring-line'

function ShareForm({ ranking, onDone }: { ranking: Ranking; onDone: () => void }) {
  const { ranked } = useAlbums()
  const { state } = useAuth()
  const shares = useShares()
  const username = state.status === 'member' ? state.username : ''
  const total = ranked.length

  const [title, setTitle] = useState(username ? `${ranking.name} by ${username}` : ranking.name)
  const [scope, setScope] = useState<'all' | 'range'>('all')
  const [fromText, setFromText] = useState('1')
  const [toText, setToText] = useState(String(Math.min(10, total)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<OwnShare | null>(null)

  const clamp = (n: number) => Math.max(1, Math.min(total, Math.round(n) || 1))
  const from = scope === 'all' ? 1 : clamp(Number(fromText))
  const to = scope === 'all' ? total : Math.max(from, clamp(Number(toText)))
  const count = to - from + 1
  const valid = total > 0 && title.trim().length > 0

  if (created) return <ShareCreated share={created} onDone={onDone} />

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        if (!valid || busy) return
        setBusy(true)
        setError(null)
        try {
          setCreated(await shares.create({ ranking, title, from, to, ranked }))
        } catch (err) {
          setError(friendlyError(err, 'share it'))
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="flex flex-col gap-4 p-5">
        <h2 id="ranking-dialog-title" className="font-medium">
          Share “<span className="break-words">{ranking.name}</span>”
        </h2>
        {total === 0 ? (
          <p className="text-sm text-muted">Rank some albums first, then share them.</p>
        ) : (
          <>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-muted">Title</span>
              <input className="input" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <div className="flex flex-col gap-2 text-sm">
              <span className="text-muted">Albums</span>
              <Segmented
                options={[
                  ['all', `Whole list (${total})`],
                  ['range', 'Range'],
                ]}
                value={scope}
                onChange={setScope}
                label="Albums to share"
                className="self-start"
              />
              {scope === 'range' && (
                <div className="flex items-center gap-2">
                  <span>From #</span>
                  <RankInput value={fromText} onChange={setFromText} onBlur={() => setFromText(String(from))} max={total} label="From rank" />
                  <span>to #</span>
                  <RankInput value={toText} onChange={setToText} onBlur={() => setToText(String(to))} max={total} label="To rank" />
                </div>
              )}
              <p className="text-xs text-muted">
                Shares {count} album{count === 1 ? '' : 's'} as they are now. Later changes won’t show; share again to update.
              </p>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className={BTN_SECONDARY} onClick={onDone}>
          Cancel
        </button>
        {total > 0 && (
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>
            {busy ? 'Sharing…' : 'Share'}
          </button>
        )}
      </div>
    </form>
  )
}

function RankInput({
  value,
  onChange,
  onBlur,
  max,
  label,
}: {
  value: string
  onChange: (v: string) => void
  onBlur: () => void
  max: number
  label: string
}) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={max}
      aria-label={label}
      className="input w-20 py-1 text-center tabular-nums"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
    />
  )
}

function ShareCreated({ share, onDone }: { share: OwnShare; onDone: () => void }) {
  const url = shareUrl(share.id)
  return (
    <div>
      <div className="flex flex-col gap-3 p-5">
        <h2 id="ranking-dialog-title" className="font-medium">
          Link ready
        </h2>
        <p className="text-sm text-muted">Anyone with this link can view “{share.title}”.</p>
        <input
          className="input text-sm"
          readOnly
          value={url}
          aria-label="Share link"
          onFocus={(e) => e.target.select()}
        />
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className="btn btn-ghost mr-auto" onClick={onDone}>
          Done
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer" className={BTN_SECONDARY} title="Opens in a new tab">
          Open
        </a>
        <CopyButton url={url} title={share.title} className="btn btn-primary" />
      </div>
    </div>
  )
}

/** Copies the link (or opens the share sheet on phones) and briefly says so. */
export function CopyButton({
  url,
  title,
  className,
  children,
}: {
  url: string
  title: string
  className: string
  children?: ReactNode
}) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(false), 1500)
    return () => clearTimeout(t)
  }, [done])

  return (
    <button
      type="button"
      className={className}
      aria-label={children ? `Copy link to ${title}` : undefined}
      title={children ? 'Copy link' : undefined}
      onClick={async () => {
        try {
          if ((await copyOrShare(url, title)) === 'copied') setDone(true)
        } catch {
          /* clipboard blocked: the link is still visible */
        }
      }}
    >
      {done ? (
        <>
          <Icon name="check" className="size-3.5" />
          Copied
        </>
      ) : (
        (children ?? 'Copy link')
      )}
    </button>
  )
}

function UnshareForm({ share, onDone }: { share: OwnShare; onDone: () => void }) {
  const shares = useShares()
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          await shares.remove(share.id)
          onDone()
        } catch (err) {
          setError(friendlyError(err, 'unshare it'))
        }
      }}
    >
      <div className="flex flex-col gap-2 p-5">
        <h2 id="ranking-dialog-title" className="font-medium">
          Unshare “<span className="break-words">{share.title}</span>”?
        </h2>
        <p className="text-sm text-muted">The link will stop working for everyone.</p>
        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className={BTN_SECONDARY} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn btn-danger">
          Unshare
        </button>
      </div>
    </form>
  )
}
