import type { PointerEvent } from 'react'

/** A row fills from the edge the pointer came in by, and drains out of the one it leaves by. */
export const fillFrom = (event: PointerEvent<HTMLElement>) => {
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty(
    '--from',
    event.clientY < box.top + box.height / 2 ? 'top' : 'bottom',
  )
}
