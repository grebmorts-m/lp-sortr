import { useEffect, type RefObject } from 'react'

/** Minimum gap between a popover and the viewport edge. */
const EDGE = 8

/**
 * Native popovers live in the top layer (viewport-fixed), so pin one under its anchor each time
 * it opens. `align` picks which edge of the anchor the popover lines up with. With a `width`,
 * the popover gets that width (shrunk to fit narrow screens) and is kept inside the viewport.
 */
export function usePopoverAnchor(
  anchorRef: RefObject<HTMLElement | null>,
  popoverRef: RefObject<HTMLElement | null>,
  align: 'left' | 'right' = 'right',
  width?: number,
) {
  useEffect(() => {
    const popover = popoverRef.current
    if (!popover) return
    const place = (e: Event) => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if ((e as ToggleEvent).newState !== 'open' || !rect) return
      const vw = document.documentElement.clientWidth
      const s = popover.style
      s.top = `${rect.bottom + 8}px`
      if (width !== undefined) {
        // Known width: compute a left edge that keeps the whole popover on screen.
        const w = Math.min(width, vw - 2 * EDGE)
        const wanted = align === 'left' ? rect.left : rect.right - w
        s.width = `${w}px`
        s.left = `${Math.min(Math.max(wanted, EDGE), vw - EDGE - w)}px`
        s.right = 'auto'
      } else if (align === 'right') {
        s.right = `${Math.max(vw - rect.right, EDGE)}px`
        s.left = 'auto'
      } else {
        s.left = `${Math.max(rect.left, EDGE)}px`
        s.right = 'auto'
      }
    }
    popover.addEventListener('beforetoggle', place)
    return () => popover.removeEventListener('beforetoggle', place)
  }, [anchorRef, popoverRef, align, width])
}

/**
 * Menu keyboard behaviour (WAI-ARIA menu pattern): on open, focus the checked item or the first;
 * ↑/↓ move with wrap-around, Home/End jump, Tab closes. Esc and light-dismiss are native.
 */
export function useMenuKeys(menuRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    const items = () => [...menu.querySelectorAll<HTMLElement>('[role^=menuitem]:not([disabled]):not([aria-disabled=true])')]
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState !== 'open') return
      const list = items()
      ;(list.find((el) => el.getAttribute('aria-checked') === 'true') ?? list[0])?.focus()
    }
    const onKey = (e: KeyboardEvent) => {
      const list = items()
      const i = list.indexOf(document.activeElement as HTMLElement)
      let next: HTMLElement | undefined
      if (e.key === 'ArrowDown') next = list[(i + 1) % list.length]
      else if (e.key === 'ArrowUp') next = list[(i - 1 + list.length) % list.length]
      else if (e.key === 'Home') next = list[0]
      else if (e.key === 'End') next = list.at(-1)
      else if (e.key === 'Tab') return menu.hidePopover()
      if (!next) return
      e.preventDefault()
      next.focus()
    }
    menu.addEventListener('toggle', onToggle)
    menu.addEventListener('keydown', onKey)
    return () => {
      menu.removeEventListener('toggle', onToggle)
      menu.removeEventListener('keydown', onKey)
    }
  }, [menuRef])
}

/** Shared look of the small popover menus. Resets type, since menus are often opened from a heading. */
export const POPOVER_CLASS =
  'font-sans text-sm font-normal normal-case tracking-normal inset-auto m-0 overflow-visible rounded-xl bg-surface-2 p-1.5 text-fg shadow-[0_12px_40px_rgb(0_0_0/0.6)] ring-1 ring-lime/30'
export const MENU_ITEM_CLASS =
  'btn w-full justify-start gap-2 whitespace-nowrap px-3 py-2 text-fg hover:bg-lime hover:text-bg focus-visible:bg-lime focus-visible:text-bg focus-visible:outline-none'
