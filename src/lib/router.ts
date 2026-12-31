import { useSyncExternalStore } from 'react'
import type { MouseEvent } from 'react'
import { prefersReducedMotion } from './env'

/**
 * Two kinds of address: "/" and "/work/<id>". The history entry remembers where the page
 * was scrolled to, so Back returns to the same place.
 */
type State = { y?: number }
type Curtain = (colour: string, swap: () => Promise<void>, from?: [number, number]) => void

let path = window.location.pathname
const listeners = new Set<() => void>()
let curtain: Curtain | null = null
let preload: (path: string) => Promise<unknown> = () => Promise.resolve()

history.scrollRestoration = 'manual'
export const instant = (top: number) =>
  window.scrollTo({ top, behavior: 'instant' as ScrollBehavior })
const painted = () =>
  new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))

const show = async (next: string) => {
  await preload(next)
  path = next
  listeners.forEach((fn) => fn())
  await painted()
}

let saving = 0
window.addEventListener(
  'scroll',
  () => {
    window.clearTimeout(saving)
    saving = window.setTimeout(() => {
      history.replaceState({ ...history.state, y: window.scrollY }, '')
    }, 120)
  },
  { passive: true },
)
window.addEventListener('popstate', (event) => {
  if (window.location.pathname === path) return
  const y = (event.state as State | null)?.y ?? 0
  void show(window.location.pathname).then(() => instant(y))
})

export const usePath = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
    () => path,
  )

export const setCurtain = (fn: Curtain | null) => {
  curtain = fn
}
export const setPreload = (fn: typeof preload) => {
  preload = fn
}

/** Goes to an address of this site. The screen switches to the colour of the place it leads to. */
export function go(to: string, colour = '#f1f3f8', from?: [number, number]) {
  const url = new URL(to, window.location.href)
  const swap = async () => {
    window.clearTimeout(saving)
    history.replaceState({ ...history.state, y: window.scrollY }, '')
    history.pushState({}, '', url)
    await show(url.pathname)
    const anchor = url.hash && document.getElementById(url.hash.slice(1))
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' as ScrollBehavior })
    else instant(0)
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }
  if (curtain && !prefersReducedMotion()) curtain(colour, swap, from)
  else void swap()
}

/** Click handler for a real link, so opening in a new tab still works. */
export const follow = (colour?: string) => (event: MouseEvent<HTMLAnchorElement>) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return
  event.preventDefault()
  // A click from the keyboard has no place on the screen, so it starts from the middle.
  const from: [number, number] | undefined = event.detail
    ? [event.clientX, event.clientY]
    : undefined
  go(event.currentTarget.getAttribute('href') ?? '/', colour, from)
}
