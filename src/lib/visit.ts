/**
 * How long this visit has spent on each part of the page, for the Daily Hours dial.
 * It lives in memory only: nothing is stored and nothing is sent.
 */
export type Run = { id: string; from: number; to: number }

const TICK = 500
let runs: Run[] = []
let elapsed = 0
const listeners = new Set<() => void>()

export const visit = {
  get runs() {
    return runs
  },
  get total() {
    return elapsed
  },
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
}

export function trackVisit() {
  const id = window.setInterval(() => {
    if (document.hidden) return
    const mid = window.innerHeight / 2
    let here = ''
    // Later panels slide over earlier ones, so the last match is the one on screen.
    document.querySelectorAll<HTMLElement>('[data-visit]').forEach((el) => {
      const { top, bottom } = el.getBoundingClientRect()
      if (top <= mid && bottom > mid) here = el.dataset.visit ?? ''
    })
    if (!here) return
    const last = runs[runs.length - 1]
    const from = elapsed
    elapsed += TICK / 1000
    if (last && last.id === here) runs = [...runs.slice(0, -1), { ...last, to: elapsed }]
    else runs = [...runs, { id: here, from, to: elapsed }]
    listeners.forEach((fn) => fn())
  }, TICK)
  return () => window.clearInterval(id)
}
