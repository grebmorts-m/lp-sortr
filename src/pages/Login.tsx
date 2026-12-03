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

  const setMode = (m: typeof mode) => {
    setModeRaw(m)
    setConfirm('')
    setShowPw(false)
    setError(null)
  }

  const register = mode === 'register'
  const longEnough = password.length >= MIN_PASSWORD
  const matches = confirm === password
  const nameOk = USERNAME.test(normalizeUsername(username))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!username.trim()) return setError('Enter your username.')
    if (!password) return setError('Enter your password.')
    if (register) {
      if (!nameOk) return setError(`Usernames need ${USERNAME_RULE}.`)
      if (!longEnough) return setError(`Passwords need at least ${MIN_PASSWORD} characters.`)
      if (!matches) return setError("The two passwords don't match.")
    }
    setBusy(true)
    try {
      await (mode === 'login' ? signIn : signUp)(username, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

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
            <label htmlFor="login-username" className="sr-only">
              Username
            </label>
            <input
              id="login-username"
              className="input"
              placeholder="Username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-describedby={register ? 'username-hint' : undefined}
              aria-invalid={register && username !== '' && !nameOk ? true : undefined}
            />
            {register && (
              <p id="username-hint" className={`-mt-1 text-xs ${username && !nameOk ? 'text-red-300' : 'text-muted'}`}>
                {USERNAME_RULE}
              </p>
            )}
            <label htmlFor="login-password" className="sr-only">
              Password
            </label>
            <PasswordInput
              id="login-password"
              placeholder="Password"
              autoComplete={register ? 'new-password' : 'current-password'}
              value={password}
              onChange={setPassword}
              visible={showPw}
              onToggle={() => setShowPw((v) => !v)}
              describedBy={register ? 'pw-hint' : undefined}
            />
            {register && (
              <>
                {!confirm && (
                  <p id="pw-hint" className={`-mt-1 text-xs ${password && !longEnough ? 'text-red-300' : 'text-muted'}`}>
                    At least {MIN_PASSWORD} characters
                  </p>
                )}
                <label htmlFor="login-confirm" className="sr-only">
                  Confirm password
                </label>
                <PasswordInput
                  id="login-confirm"
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={setConfirm}
                  visible={showPw}
                  onToggle={() => setShowPw((v) => !v)}
                  invalid={confirm !== '' && !matches}
                  describedBy="confirm-hint"
                />
                {confirm && (
                  <p
                    id="confirm-hint"
                    aria-live="polite"
                    className={`-mt-1 flex items-center gap-1 text-xs ${matches ? 'text-muted' : 'text-red-300'}`}
                  >
                    {matches && longEnough && <Icon name="check" className="size-3.5 text-lime" />}
                    {matches
                      ? longEnough
                        ? 'Passwords match'
                        : `Passwords match, but need at least ${MIN_PASSWORD} characters`
                      : "Passwords don't match"}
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
          <button className="btn btn-ghost" onClick={tryAsGuest}>Just try it out →</button>
          <p className="mt-1 text-xs text-muted">No account needed. Saved in this browser.</p>
        </div>
      </div>
    </div>
  )
}
