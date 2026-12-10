import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useAlbums } from "../data/AlbumsContext";
import {
  MENU_ITEM_CLASS,
  POPOVER_CLASS,
  useMenuKeys,
  usePopoverAnchor,
} from "./popover";
import Icon from "./Icon";
import { UNDO_KEYS } from "./Toast";

const BANNER_KEY = "lp-sortr:guest-banner-hidden";
const bannerHidden = () => {
  try {
    return sessionStorage.getItem(BANNER_KEY) === "1";
  } catch {
    return false;
  }
};

export const SEARCH_INPUT_ID = "album-search";

export default function Header() {
  const { state } = useAuth();
  const [hideBanner, setHideBanner] = useState(bannerHidden);
  const { ranked, shortlist } = useAlbums();
  const navigate = useNavigate();
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-9 items-center rounded-lg px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime ${
      isActive
        ? "bg-lime text-bg"
        : "text-muted hover:bg-surface-2 hover:text-fg"
    }`;
  const count = "ml-1.5 text-xs tabular-nums opacity-70";

  // "/" jumps to search from anywhere, unless you're typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (
        t.closest('input, textarea, select, [contenteditable="true"], dialog')
      )
        return;
      e.preventDefault();
      navigate("/");
      requestAnimationFrame(() =>
        document.getElementById(SEARCH_INPUT_ID)?.focus(),
      );
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navigate]);

  const guest = state.status === "guest";
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <span className="hidden font-display text-2xl font-semibold leading-none sm:inline">
            LP Sortr
          </span>
          <nav aria-label="Main" className="flex min-w-0 items-center gap-1">
            <NavLink to="/" end className={tab} title="Search (press /)">
              Search
            </NavLink>
            <NavLink to="/ranking" className={tab}>
              Ranking <span className={count}>{ranked.length}</span>
            </NavLink>
            <NavLink to="/shortlist" className={tab}>
              Shortlist <span className={count}>{shortlist.length}</span>
            </NavLink>
          </nav>
          <AccountMenu nudge={guest && hideBanner} />
        </div>
      </header>
      {/* Outside the sticky header, so it scrolls away; once dismissed, the avatar keeps a small dot. */}
      {guest && !hideBanner && (
        <GuestBanner
          onHide={() => {
            setHideBanner(true);
            try {
              sessionStorage.setItem(BANNER_KEY, "1");
            } catch {
              /* not critical */
            }
          }}
        />
      )}
    </>
  );
}

function GuestBanner({ onHide }: { onHide: () => void }) {
  const { toSignUp } = useAuth();
  return (
    <div className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-5xl items-center gap-2 py-1 pl-4 pr-1.5 text-xs text-muted">
        <p className="min-w-0 flex-1 text-pretty">
          You're trying it out: your lists are saved in this browser only.{" "}
          <button
            type="button"
            onClick={toSignUp}
            className="font-medium text-fg underline underline-offset-2 hover:text-lime"
          >
            Create an account
          </button>{" "}
          to keep them.
        </p>
        <button
          type="button"
          onClick={onHide}
          className="btn btn-ghost size-9 shrink-0 p-0"
          aria-label="Hide this note"
          title="Hide"
        >
          <Icon name="close" className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

function AccountMenu({ nudge }: { nudge: boolean }) {
  const { state, signOut } = useAuth();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const member = state.status === "member";
  const name = member ? state.username : "Guest";

  usePopoverAnchor(buttonRef, menuRef, "right");
  useMenuKeys(menuRef);

  return (
    <div className="ml-auto">
      <button
        ref={buttonRef}
        type="button"
        popoverTarget="account-menu"
        aria-label={`Account: ${name}`}
        aria-haspopup="menu"
        title={name}
        className="relative grid size-10 place-items-center rounded-full bg-surface-2 font-semibold text-fg ring-1 ring-line transition hover:ring-lime/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        {member ? (
          name.charAt(0).toUpperCase()
        ) : (
          <Icon name="person" className="size-5 text-muted" />
        )}
        {nudge && (
          <span
            aria-hidden
            className="absolute right-0 top-0 size-2.5 rounded-full bg-fg ring-2 ring-bg"
          />
        )}
      </button>
      <div
        ref={menuRef}
        id="account-menu"
        popover="auto"
        role="menu"
        className={POPOVER_CLASS}
      >
        <span
          aria-hidden
          className="absolute -top-1.5 right-3 size-3 rotate-45 border-t border-l border-lime/30 bg-surface-2"
        />
        <button
          type="button"
          role="menuitem"
          className={MENU_ITEM_CLASS}
          onClick={() => {
            menuRef.current?.hidePopover();
            signOut();
          }}
        >
          <svg
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            {member ? (
              <path d="M6 14H3.5A1.5 1.5 0 0 1 2 12.5v-9A1.5 1.5 0 0 1 3.5 2H6M10.5 11.5 14 8l-3.5-3.5M14 8H6" />
            ) : (
              <path d="M10 2h2.5A1.5 1.5 0 0 1 14 3.5v9a1.5 1.5 0 0 1-1.5 1.5H10M6.5 11.5 10 8 6.5 4.5M10 8H2" />
            )}
          </svg>
          {member ? "Log out" : "Log in or create account"}
        </button>
        {!member && (
          <p className="max-w-56 px-3 pb-1 pt-0.5 text-xs text-muted">
            Your lists are saved in this browser only until you make an account.
          </p>
        )}
        <div className="my-1.5 border-t border-line" />
        <p className="px-3 pb-1.5 pt-0.5 text-xs text-muted">
          Shortcuts: <kbd className="font-sans text-fg">/</kbd> search ·{" "}
          <kbd className="font-sans text-fg">{UNDO_KEYS}</kbd> undo
        </p>
      </div>
    </div>
  );
}
