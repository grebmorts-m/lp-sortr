import { useState, type FormEvent } from 'react'
import { USERNAME, USERNAME_RULE, normalizeUsername, useAuth } from '../auth/AuthContext'
import { supabase } from '../data/supabase'
import ErrorBanner from '../components/ErrorBanner'
import Icon from '../components/Icon'
import PasswordInput from '../components/PasswordInput'
import Segmented from '../components/Segmented'

const MIN_PASSWORD = 6

export default function Login() {
  const { signIn, signUp, tryAsGuest, loginMode } = useAuth()
  const [mode, setModeRaw] = useState<'login' | 'register'>(loginMode)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  /** Shared by both password fields, so they can be compared as text. */
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  type Field = 'username' | 'password' | 'confirm'
  /** Problems found on submit, shown under their own field. The banner is for the server's answer. */
  const [fieldErr, setFieldErr] = useState<Partial<Record<Field, string>>>({})

  const setMode = (m: typeof mode) => {
    setModeRaw(m)
    setConfirm('')
    setShowPw(false)
    setError(null)
    setFieldErr({})
  }

  const register = mode === 'register'
  const longEnough = password.length >= MIN_PASSWORD
  const matches = confirm === password
  const nameOk = USERNAME.test(normalizeUsername(username))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const errs: Partial<Record<Field, string>> = {}
    if (!username.trim()) errs.username = 'Enter your username.'
    else if (register && !nameOk) errs.username = `Usernames need ${USERNAME_RULE}.`
    if (!password) errs.password = 'Enter your password.'
    else if (register && !longEnough) errs.password = `Needs at least ${MIN_PASSWORD} characters.`
    if (register && password && !matches) errs.confirm = "The two passwords don't match."
    setFieldErr(errs)
    const first = (['username', 'password', 'confirm'] as const).find((f) => errs[f])
    if (first) return document.getElementById(`login-${first}`)?.focus()
    setBusy(true)
    try {
      await (mode === 'login' ? signIn : signUp)(username, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const label = 'text-sm font-medium text-fg/90'
  const hint = (bad: boolean) => `-mt-1 text-xs ${bad ? 'text-red-300' : 'text-muted'}`

  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-display text-5xl font-semibold">LP Sortr</h1>
          <p className="mt-1 text-muted">Rank the albums you've heard. Shortlist the ones you haven't.</p>
        </div>

        {supabase ? (
          <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-2xl bg-surface p-5 ring-1 ring-line">
            <Segmented
              options={[
                ['login', 'Log in'],
                ['register', 'Create account'],
              ]}
              value={mode}
              onChange={setMode}
              label="Log in or create an account"
              stretch
              inset
            />
            <ErrorBanner message={error} />
            <label htmlFor="login-username" className={`${label} mt-1`}>
              Username
            </label>
            <input
              id="login-username"
              className={`input -mt-1.5 ${fieldErr.username ? 'border-red-500/60 focus:border-red-500/80 focus:ring-red-500/20' : ''}`}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                setFieldErr((f) => ({ ...f, username: undefined }))
              }}
              aria-describedby={register || fieldErr.username ? 'username-hint' : undefined}
              aria-invalid={fieldErr.username || (register && username !== '' && !nameOk) ? true : undefined}
            />
            {(register || fieldErr.username) && (
              <p id="username-hint" className={hint(!!fieldErr.username || (register && !!username && !nameOk))}>
                {fieldErr.username ?? USERNAME_RULE}
              </p>
            )}
            <label htmlFor="login-password" className={label}>
              Password
            </label>
            <PasswordInput
              id="login-password"
              className="-mt-1.5"
              autoComplete={register ? 'new-password' : 'current-password'}
              value={password}
              onChange={(v) => {
                setPassword(v)
                setFieldErr((f) => ({ ...f, password: undefined }))
              }}
              visible={showPw}
              onToggle={() => setShowPw((v) => !v)}
              invalid={!!fieldErr.password}
              describedBy={register || fieldErr.password ? 'pw-hint' : undefined}
            />
            {(register || fieldErr.password) && (
              <p id="pw-hint" className={hint(!!fieldErr.password || (register && !!password && !longEnough))}>
                {fieldErr.password ?? `At least ${MIN_PASSWORD} characters`}
              </p>
            )}
            {register && (
              <>
                <label htmlFor="login-confirm" className={label}>
                  Confirm password
                </label>
                <PasswordInput
                  id="login-confirm"
                  className="-mt-1.5"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(v) => {
                    setConfirm(v)
                    setFieldErr((f) => ({ ...f, confirm: undefined }))
                  }}
                  visible={showPw}
                  onToggle={() => setShowPw((v) => !v)}
                  invalid={!!fieldErr.confirm || (confirm !== '' && !matches)}
                  describedBy="confirm-hint"
                />
                {(confirm || fieldErr.confirm) && (
                  <p id="confirm-hint" aria-live="polite" className={`${hint(!matches)} flex items-center gap-1`}>
                    {matches && <Icon name="check" className="size-3.5 text-lime" />}
                    {matches ? 'Passwords match' : (fieldErr.confirm ?? "Passwords don't match")}
                  </p>
                )}
              </>
            )}
            <button className="btn btn-primary py-2" disabled={busy}>
              {busy ? (register ? 'Creating account…' : 'Logging in…') : register ? 'Create account' : 'Log in'}
            </button>
            {register && (
              <ul className="flex list-disc flex-col gap-1 pl-4 text-xs text-muted marker:text-faint">
                <li>Anything you added while trying it out in this browser moves to your new account.</li>
                <li>There's no password reset by email, so keep your password somewhere safe.</li>
              </ul>
            )}
          </form>
        ) : (
          <p className="rounded-xl bg-surface p-4 text-center text-sm text-muted">
            Accounts aren't set up on this site yet, but you can still try everything below.
          </p>
        )}

        <div className="mt-6 text-center">
          <button className="btn btn-ghost ring-1 ring-line" onClick={tryAsGuest}>
            Just try it out
          </button>
          <p className="mt-1 text-xs text-muted">No account needed. Saved in this browser.</p>
        </div>
      </div>
    </div>
  )
}
