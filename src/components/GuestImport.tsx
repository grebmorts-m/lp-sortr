import { useEffect, useRef, useState } from 'react'
import { IMPORT_PENDING } from '../auth/AuthContext'
import { friendlyError } from '../data/errors'
import { clearGuestData, readGuestData } from '../data/localStore'
import { supabase } from '../data/supabase'
import { importGuestData } from '../data/supabaseStore'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Albums and lists collected in this browser while trying the app out. */
export function guestSummary() {
  const { rankings, entries } = readGuestData()
  return { rankings, entries, albums: entries.length, has: entries.length > 0 }
}

export const importPending = () => localStorage.getItem(IMPORT_PENDING) === '1'

async function runImport() {
  if (!supabase) throw new Error('Accounts are not configured')
  const { rankings, entries } = readGuestData()
  // Upserts that skip duplicates, so a retry after a partial failure is safe.
  await importGuestData(supabase, rankings, entries)
  // Only forget the guest copy once the account has it.
  clearGuestData()
  localStorage.removeItem(IMPORT_PENDING)
}

/**
 * Right after sign-up: moves the guest lists into the new account before the app loads,
 * so the account doesn't start with an empty default list beside them.
 */
export function ImportScreen({ onDone }: { onDone: (moved: number) => void }) {
  const [albums] = useState(() => guestSummary().albums)
  const [state, setState] = useState<'moving' | 'error'>('moving')
  const [error, setError] = useState('')
  const started = useRef(false)

  const start = async () => {
    setState('moving')
    try {
      await runImport()
      onDone(albums)
    } catch (e) {
      setError(friendlyError(e, 'move your lists'))
      setState('error')
    }
  }
  // Once, even when StrictMode runs effects twice.
  useEffect(() => {
    if (started.current) return
    started.current = true
    start()
  }, [])

  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div role="status" aria-live="polite" className="w-full max-w-sm rounded-2xl bg-surface p-5 ring-1 ring-line">
        {state !== 'error' ? (
          <>
            <h1 className="font-medium">Moving your lists into your account…</h1>
            <p className="mt-1 text-sm text-muted">{plural(albums, 'album')} from trying it out in this browser.</p>
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full w-1/3 animate-pulse rounded-full bg-lime" />
            </div>
          </>
        ) : (
          <>
            <h1 className="font-medium">Your lists didn't move yet</h1>
            <p className="mt-1 text-sm text-muted">{error} They're still saved in this browser.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn btn-primary" onClick={start}>
                Try again
              </button>
              <button
                type="button"
                className="btn btn-ghost ring-1 ring-line"
                onClick={() => {
                  // Keep the guest copy; the app offers it again later.
                  localStorage.removeItem(IMPORT_PENDING)
                  onDone(0)
                }}
              >
                Continue without them
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/**
 * For an account that logged in on a browser that still has guest lists: offer to add them
 * (as their own lists) or throw them away.
 */
export function ImportOffer({ onImported }: { onImported: (moved: number) => void }) {
  const [summary, setSummary] = useState(guestSummary)
  const [state, setState] = useState<'offer' | 'moving' | 'confirm-discard' | 'error'>('offer')
  const [error, setError] = useState('')
  if (!summary.has) return null

  const add = async () => {
    setState('moving')
    try {
      await runImport()
      onImported(summary.albums)
    } catch (e) {
      setError(friendlyError(e, 'add them'))
      setState('error')
    }
  }

  return (
    <div role="region" aria-label="Lists from trying it out" className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm">
        <p className="min-w-0 flex-1 text-muted">
          {state === 'confirm-discard'
            ? `Throw away the ${plural(summary.albums, 'album')} from trying it out? They aren't in your account.`
            : state === 'error'
              ? `${error} They're still saved in this browser.`
              : `This browser still has ${plural(summary.albums, 'album')} from trying LP Sortr out. Add them to your account as their own list?`}
        </p>
        <div className="flex gap-2">
          {state === 'confirm-discard' ? (
            <>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  clearGuestData()
                  setSummary(guestSummary())
                }}
              >
                Throw away
              </button>
              <button type="button" className="btn btn-ghost ring-1 ring-line" onClick={() => setState('offer')}>
                Keep them
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-primary" disabled={state === 'moving'} onClick={add}>
                {state === 'moving' ? 'Adding…' : state === 'error' ? 'Try again' : 'Add to my account'}
              </button>
              <button type="button" className="btn btn-ghost" disabled={state === 'moving'} onClick={() => setState('confirm-discard')}>
                Discard
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
