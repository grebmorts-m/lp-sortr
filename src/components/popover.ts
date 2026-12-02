import { useEffect, type RefObject } from 'react'

/**
 * Native popovers live in the top layer (viewport-fixed), so pin one under its anchor each time
 * it opens. `align` picks which edge of the anchor the popover lines up with.
 */
export function usePopoverAnchor(
  anchorRef: RefObject<HTMLElement | null>,
  popoverRef: RefObject<HTMLElement | null>,
  align: 'left' | 'right' = 'right',
) {
  useEffect(() => {
    const popover = popoverRef.current
    if (!popover) return
    const place = (e: Event) => {
      const rect = anchorRef.current?.getBoundingClientRect()
      if ((e as ToggleEvent).newState !== 'open' || !rect) return
      popover.style.top = `${rect.bottom + 8}px`
      if (align === 'right') {
        popover.style.right = `${window.innerWidth - rect.right}px`
        popover.style.left = 'auto'
      } else {
        popover.style.left = `${rect.left}px`
        popover.style.right = 'auto'
      }
    }
    popover.addEventListener('beforetoggle', place)
    return () => popover.removeEventListener('beforetoggle', place)
  }, [anchorRef, popoverRef, align])
}

/** Shared look of the small popover menus. */
export const POPOVER_CLASS =
  'inset-auto m-0 overflow-visible rounded-xl bg-surface-2 p-1.5 text-fg shadow-[0_12px_40px_rgb(0_0_0/0.6)] ring-1 ring-lime/30'
export const MENU_ITEM_CLASS =
  'btn w-full justify-start gap-2 whitespace-nowrap px-3 py-2 text-fg hover:bg-lime hover:text-bg'
