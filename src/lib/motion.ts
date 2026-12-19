import Lenis from 'lenis'
import { prefersReducedMotion } from './env'

let lenis: Lenis | null = null

/**
 * Inertial scrolling for the whole page. Lenis keeps the native scroll position (so
 * `position: sticky`, anchors and the scrollbar all still work) and only eases it.
 * With reduced motion it is never started and the page scrolls natively.
 */
export function startSmoothScroll(): () => void {
  if (prefersReducedMotion()) return () => {}
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true })
  let raf = 0
  const frame = (time: number) => {
    lenis?.raf(time)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => {
    cancelAnimationFrame(raf)
    lenis?.destroy()
    lenis = null
  }
}

/** A flight to an anchor, eased when smooth scrolling is on and instant otherwise. */
export function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  if (lenis) lenis.scrollTo(target, { offset: id === 'top' ? 0 : -24, duration: 1.4 })
  else target.scrollIntoView({ behavior: 'instant' as ScrollBehavior })
}

/**
 * Anything marked `data-reveal` gets `data-in` once it is a little way onto the screen,
 * and the stylesheet animates it in. Once in, it stays in.
 */
export function startReveals(): () => void {
  const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    els.forEach((el) => (el.dataset.in = ''))
    return () => {}
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        ;(entry.target as HTMLElement).dataset.in = ''
        observer.unobserve(entry.target)
      }
    },
    { rootMargin: '0px 0px -40px 0px' },
  )
  els.forEach((el) => observer.observe(el))
  // Elements that arrive later (a heading swapped after the crackme is beaten) are watched too.
  const added = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement && node.matches('[data-reveal]:not([data-in])')) {
          observer.observe(node)
        }
      })
    }
  })
  added.observe(document.body, { childList: true, subtree: true })
  return () => {
    observer.disconnect()
    added.disconnect()
  }
}

/** Calls `paint` once per frame while the page scrolls or resizes. */
export function onScrollFrame(paint: () => void): () => void {
  let raf = 0
  const schedule = () => {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0
        paint()
      })
  }
  paint()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
  }
}
