/**
 * Turns an error from Supabase, fetch or the browser into a sentence a person can act on.
 * The raw error goes to the console for debugging.
 */
export function friendlyError(e: unknown, action = 'save that'): string {
  console.error(e)
  const raw = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e)
  if (/failed to fetch|networkerror|network request failed|load failed|timed? ?out/i.test(raw)) {
    return `Couldn't ${action}: the connection dropped. Check you're online, then try again.`
  }
  if (/rate limit|too many requests|429/i.test(raw)) {
    return `Couldn't ${action} just now: too many requests. Wait a minute, then try again.`
  }
  if (/jwt|session|not authenticated|401|403/i.test(raw)) {
    return `Couldn't ${action}: you've been signed out. Log in again, then try again.`
  }
  return `Couldn't ${action}. Try again in a moment.`
}
