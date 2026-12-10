import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../data/supabase'
import { friendlyError } from '../data/errors'

const GUEST_FLAG = 'lp-sortr:guest'
/** Set while signing up, so the new account picks up what was collected as a guest. */
export const IMPORT_PENDING = 'lp-sortr:import-pending'
const EMAIL_DOMAIN = 'users.lp-sortr.app'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'guest' }
  | { status: 'member'; username: string; session: Session }

interface AuthApi {
  state: AuthState
  /** Which tab the login screen should open on. */
  loginMode: 'login' | 'register'
  /** Leave guest mode for the login screen, opened on "Create account". Guest lists stay for importing. */
  toSignUp(): void
  signIn(username: string, password: string): Promise<void>
  signUp(username: string, password: string): Promise<void>
  tryAsGuest(): void
  signOut(): Promise<void>
}

const Ctx = createContext<AuthApi | null>(null)

export const USERNAME = /^[a-z0-9_]{3,20}$/
export const USERNAME_RULE = '3–20 characters: letters, digits or _'

export function normalizeUsername(u: string) {
  return u.trim().toLowerCase()
}
const toEmail = (u: string) => `${normalizeUsername(u)}@${EMAIL_DOMAIN}`
const usernameOf = (s: Session) =>
  (s.user.user_metadata?.username as string | undefined) ?? s.user.email?.split('@')[0] ?? 'user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_FLAG) === '1')
  const [loginMode, setLoginMode] = useState<'login' | 'register'>('login')

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const api = useMemo<AuthApi>(() => {
    const state: AuthState =
      session === undefined
        ? { status: 'loading' }
        : session
          ? { status: 'member', username: usernameOf(session), session }
          : guest
            ? { status: 'guest' }
            : { status: 'signedOut' }

    const leaveGuest = () => {
      localStorage.removeItem(GUEST_FLAG)
      setGuest(false)
    }

    return {
      state,
      loginMode,
      toSignUp() {
        setLoginMode('register')
        leaveGuest()
      },
      async signIn(username, password) {
        if (!supabase) throw new Error("Accounts aren't set up on this site. Use “Just try it out” instead.")
        const { error } = await supabase.auth.signInWithPassword({ email: toEmail(username), password })
        if (error) {
          if (error.message === 'Invalid login credentials') {
            throw new Error("Wrong username or password. Passwords can't be reset by email, so if you're locked out, ask whoever runs this site.")
          }
          throw new Error(friendlyError(error, 'log you in'))
        }
        leaveGuest()
      },
      async signUp(username, password) {
        if (!supabase) throw new Error("Accounts aren't set up on this site. Use “Just try it out” instead.")
        const name = normalizeUsername(username)
        if (!USERNAME.test(name)) throw new Error(`Usernames need ${USERNAME_RULE}.`)
        // Flag first: the new session switches the app over before this function returns.
        localStorage.setItem(IMPORT_PENDING, '1')
        const { data, error } = await supabase.auth.signUp({
          email: toEmail(name),
          password,
          options: { data: { username: name } },
        })
        if (error || !data.session) {
          localStorage.removeItem(IMPORT_PENDING)
          if (error && /already registered/i.test(error.message)) throw new Error('That username is taken. Try another one.')
          if (error && /password/i.test(error.message)) throw new Error(error.message)
          if (!error) {
            console.error('Sign-up returned no session: turn off "Confirm email" in Supabase.')
            throw new Error("Accounts can't be created right now. Use “Just try it out” for now; your lists can move to an account later.")
          }
          throw new Error(friendlyError(error, 'create your account'))
        }
        leaveGuest()
      },
      tryAsGuest() {
        localStorage.setItem(GUEST_FLAG, '1')
        setGuest(true)
      },
      async signOut() {
        if (state.status === 'member' && supabase) await supabase.auth.signOut()
        setLoginMode('login')
        leaveGuest()
      },
    }
  }, [session, guest, loginMode])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth outside AuthProvider')
  return ctx
}
