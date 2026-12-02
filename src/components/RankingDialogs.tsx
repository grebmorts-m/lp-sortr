import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAlbums } from '../data/AlbumsContext'
import type { Ranking } from '../data/types'

type Mode = { kind: 'create' } | { kind: 'rename'; ranking: Ranking } | { kind: 'delete'; ranking: Ranking }

interface RankingDialogsApi {
  create(): void
  rename(ranking: Ranking): void
  remove(ranking: Ranking): void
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

function DeleteForm({ ranking, onDone }: { ranking: Ranking; onDone: () => void }) {
  const { deleteRanking, rankings } = useAlbums()
  const last = rankings.length <= 1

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
            : 'Its ranking and shortlist will be deleted. This can’t be undone.'}
        </p>
      </div>
      <div className="flex justify-end gap-2 border-t border-line p-4">
        <button type="button" className="btn btn-ghost ring-1 ring-line" onClick={onDone}>
          {last ? 'OK' : 'Cancel'}
        </button>
        {!last && (
          <button type="submit" className="btn bg-red-400 text-bg hover:bg-red-400/85">
            Delete
          </button>
        )}
      </div>
    </form>
  )
}
