import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../auth/AuthContext";
import { useAlbums } from "../data/AlbumsContext";
import { useShares } from "../data/shares";
import {
  MENU_ITEM_CLASS,
  POPOVER_CLASS,
  useMenuKeys,
  usePopoverAnchor,
} from "./popover";
import { useRankingDialogs } from "./RankingDialogs";

/**
 * A button that opens a menu of ranking lists: switch between them, or create, rename
 * and delete one. Closes when clicking elsewhere.
 */
export default function RankingMenu({
  className,
  label,
  align = "left",
  onSelect,
  children,
}: {
  className: string;
  /** Tooltip, and what's announced after the button's visible text (e.g. "switch list"). */
  label: string;
  align?: "left" | "right";
  /** Called after a list is picked. */
  onSelect?: () => void;
  children: ReactNode;
}) {
  const { rankings, current, selectRanking, ranked } = useAlbums();
  const dialogs = useRankingDialogs();
  const shares = useShares();
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  usePopoverAnchor(buttonRef, menuRef, align, 256);
  useMenuKeys(menuRef);
  const { state, toSignUp } = useAuth();
  const guest = state.status === "guest";

  const hide = () => menuRef.current?.hidePopover();
  const action = (fn: () => void) => () => {
    hide();
    fn();
  };

  return (
    <>
      {/* The visible text stays the accessible name (it's often the page heading); the label follows it. */}
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        aria-haspopup="menu"
        title={label}
        className={className}
      >
        {children}
        <span className="sr-only">, {label}</span>
      </button>
      {createPortal(
        <div
          ref={menuRef}
          id={id}
          popover="auto"
          role="menu"
          aria-label="Your lists"
          className={POPOVER_CLASS}
        >
          <p
            aria-hidden
            className="px-3 pb-1 pt-1.5 text-xs font-medium uppercase tracking-wide text-muted"
          >
            Your lists
          </p>
          <div className="max-h-72 overflow-y-auto">
            {rankings.map((r) => {
              const active = r.id === current?.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  title={r.name}
                  onClick={action(() => {
                    selectRanking(r.id);
                    onSelect?.();
                  })}
                  className={`${MENU_ITEM_CLASS} ${active ? "text-lime" : ""}`}
                >
                  <svg
                    viewBox="0 0 16 16"
                    className={`size-4 shrink-0 ${active ? "" : "invisible"}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M3 8.5 6.5 12 13 4.5" />
                  </svg>
                  <span className="min-w-0 flex-1 truncate text-left">
                    {r.name}
                  </span>
                  {active && (
                    <span className="text-xs tabular-nums opacity-60">
                      {ranked.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="my-1.5 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            className={MENU_ITEM_CLASS}
            onClick={action(dialogs.create)}
          >
            <Icon d="M8 3v10M3 8h10" />
            New list…
          </button>
          {current && (
            <>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM_CLASS}
                onClick={action(() => dialogs.rename(current))}
              >
                <Icon d="M11 2.5 13.5 5 6 12.5H3.5V10z" />
                <span className="min-w-0 truncate">
                  Rename “{current.name}”…
                </span>
              </button>
              {shares.enabled ? (
                <button
                  type="button"
                  role="menuitem"
                  className={MENU_ITEM_CLASS}
                  onClick={action(() => dialogs.share(current))}
                >
                  <Icon d={SHARE} />
                  <span className="min-w-0 truncate">
                    Share “{current.name}”…
                  </span>
                </button>
              ) : (
                guest && (
                  // Guests can't share yet, but should know it exists and what unlocks it.
                  <button
                    type="button"
                    role="menuitem"
                    className={`${MENU_ITEM_CLASS} text-muted`}
                    onClick={action(toSignUp)}
                  >
                    <Icon d={SHARE} />
                    <span className="min-w-0 truncate">
                      Share… <span className="text-xs">needs an account</span>
                    </span>
                  </button>
                )
              )}
              {rankings.length > 1 && (
                <button
                  type="button"
                  role="menuitem"
                  className={`${MENU_ITEM_CLASS} text-red-300 hover:bg-red-950/70! hover:text-red-200!`}
                  onClick={action(() => dialogs.remove(current))}
                >
                  <Icon d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9" />
                  <span className="min-w-0 truncate">
                    Delete “{current.name}”…
                  </span>
                </button>
              )}
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

const SHARE =
  "M8 10V2.5M5 5.5l3-3 3 3M3.5 8.5v4A1.5 1.5 0 0 0 5 14h6a1.5 1.5 0 0 0 1.5-1.5v-4";

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}
