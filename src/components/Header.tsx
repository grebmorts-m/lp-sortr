import { useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAlbums } from '../data/AlbumsContext'
import { MENU_ITEM_CLASS, POPOVER_CLASS, usePopoverAnchor } from './popover'
import RankingMenu from './RankingMenu'

export default function Header() {
  const { state } = useAuth()
  const { ranked, shortlist, current } = useAlbums()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const tab = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-lime text-bg'
        : 'text-muted hover:bg-surface-2 hover:text-fg'
    }`

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span className="hidden font-display text-2xl font-semibold leading-none sm:inline">LP Sortr</span>
        <nav className="flex min-w-0 items-center gap-1">
          <NavLink to="/" end className={tab}>Search</NavLink>
          <span className="flex min-w-0 items-center">
            <NavLink to="/ranking" className={(a) => `${tab(a)} flex min-w-0 items-center`} title={current?.name}>
              <span className="max-w-[9rem] truncate">{current?.name ?? 'Ranking'}</span>
              <span className="ml-1 text-xs opacity-60">{ranked.length}</span>
            </NavLink>
            <RankingMenu
              label="Switch ranking list"
              // Stay on the shortlist when switching from there; otherwise show the ranking.
              onSelect={() => pathname !== '/shortlist' && navigate('/ranking')}
              className="grid h-8 w-6 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-lime"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 6l4 4 4-4" />
              </svg>
            </RankingMenu>
          </span>
          <NavLink to="/shortlist" className={tab}>
            Shortlist <span className="ml-1 text-xs opacity-60">{shortlist.length}</span>
          </NavLink>
        </nav>
        <AccountMenu />
      </div>
      {state.status === 'guest' && (
        <div className="bg-lime-soft px-4 py-1.5 text-center text-xs text-lime">
          You're trying it out — lists are saved in this browser only. Create an account to keep them.
        </div>
      )}
    </header>
  )
}

function AccountMenu() {
  const { state, signOut } = useAuth()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const member = state.status === 'member'
  const name = member ? state.username : 'Guest'

  usePopoverAnchor(buttonRef, menuRef, 'right')

  return (
    <div className="ml-auto">
      <button
        ref={buttonRef}
        type="button"
        popoverTarget="account-menu"
        aria-label={`Account: ${name}`}
        aria-haspopup="menu"
        title={name}
        className="grid size-9 place-items-center rounded-full bg-lime-soft font-semibold text-lime ring-1 ring-lime/40 transition hover:bg-lime hover:text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        {name.charAt(0).toUpperCase()}
      </button>
      <div
        ref={menuRef}
        id="account-menu"
        popover="auto"
        role="menu"
        className={POPOVER_CLASS}
      >
        <span aria-hidden className="absolute -top-1.5 right-3 size-3 rotate-45 border-t border-l border-lime/30 bg-surface-2" />
        <button
          type="button"
          role="menuitem"
          className={MENU_ITEM_CLASS}
          onClick={() => {
            menuRef.current?.hidePopover()
            signOut()
          }}
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {member ? (
              <path d="M6 14H3.5A1.5 1.5 0 0 1 2 12.5v-9A1.5 1.5 0 0 1 3.5 2H6M10.5 11.5 14 8l-3.5-3.5M14 8H6" />
            ) : (
              <path d="M10 2h2.5A1.5 1.5 0 0 1 14 3.5v9a1.5 1.5 0 0 1-1.5 1.5H10M6.5 11.5 10 8 6.5 4.5M10 8H2" />
            )}
          </svg>
          {member ? 'Log out' : 'Sign up / log in'}
        </button>
      </div>
    </div>
  )
}
