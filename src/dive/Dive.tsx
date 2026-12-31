import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import Hero from '../components/Hero'
import { PROJECTS } from '../data/projects'
import { hero, meta, work } from '../data/site'
import { prefersReducedMotion } from '../lib/env'
import { follow } from '../lib/router'
import type { Dive as Engine, Report } from './scene'

/** Kept here as well as in scene.ts, so the page has its height before three.js arrives. */
const FIRST = 2.3
const STEP = 1.15
const LENGTH = FIRST + STEP * (PROJECTS.length - 1) + 0.95

/** The words over each depth: light on dark water, dark on light. */
const INK = ['#ffffff', '#1e1b18', '#f6ead9', '#12302c', '#f0e4cd', '#2b1a12', '#e3f4f2', '#fff6e2']

/** The water at each stop, for the ink on the buttons. */
const WATER = [
  '#141b52',
  '#f2bd3d',
  '#24130a',
  '#cfe5df',
  '#12262b',
  '#e3b878',
  '#063f3d',
  '#0b0f16',
]

const canDive = () => {
  if (prefersReducedMotion()) return false
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

const START: Report = { stop: -1, under: false, intro: true, deep: false, dark: 0 }

/**
 * The first screen, and the twelve after it: a sea with the name standing in it, and
 * a fall past one monument per project. The scroll is the camera. The words are ordinary HTML on top, so
 * they can be read, found and clicked without the picture.
 */
export default function Dive() {
  const [able] = useState(canDive)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [at, setAt] = useState<Report>(START)
  const [night] = useState(() => {
    const h = (new Date().getUTCHours() + 5) % 24
    return h < 6 || h >= 18
  })
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const host = root.current
    const el = canvas.current
    if (!able || !host || !el) return
    let engine: Engine | null = null
    let gone = false
    const off: (() => void)[] = []

    const begin = async () => {
      const [{ Dive: Scene }] = await Promise.all([
        import('./scene'),
        document.fonts.load('64px "IBM Plex Mono"').catch(() => null),
      ])
      if (gone) return
      const view = el.parentElement!
      engine = new Scene(el, `${hero.above} ${hero.below} ${meta.name}. ${hero.who} `, setAt)
      const fit = () => engine?.resize(view.clientWidth, view.clientHeight)
      const read = (jump = false) =>
        engine?.scroll(Math.max(0, -host.getBoundingClientRect().top / view.clientHeight), jump)
      const onScroll = () => read()
      const onMove = (event: PointerEvent) =>
        engine?.point(
          (event.clientX / window.innerWidth) * 2 - 1,
          (event.clientY / window.innerHeight) * 2 - 1,
        )
      const onDown = (event: PointerEvent) =>
        engine?.touch(
          (event.clientX / window.innerWidth) * 2 - 1,
          (event.clientY / window.innerHeight) * 2 - 1,
        )
      fit()
      read(true)
      if (new URLSearchParams(window.location.search).has('still'))
        (window as unknown as { dive: Engine }).dive = engine
      else {
        const watch = new IntersectionObserver(([entry]) =>
          entry.isIntersecting ? engine?.start() : engine?.stop(),
        )
        watch.observe(host)
        off.push(() => watch.disconnect())
      }
      const size = new ResizeObserver(fit)
      size.observe(view)
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('pointermove', onMove, { passive: true })
      view.addEventListener('pointerdown', onDown)
      const lost = (event: Event) => {
        event.preventDefault()
        setFailed(true)
      }
      el.addEventListener('webglcontextlost', lost)
      off.push(() => {
        size.disconnect()
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('pointermove', onMove)
        view.removeEventListener('pointerdown', onDown)
        el.removeEventListener('webglcontextlost', lost)
      })
      setReady(true)
    }
    begin().catch(() => {
      if (!gone) setFailed(true)
    })
    return () => {
      gone = true
      off.forEach((fn) => fn())
      engine?.dispose()
    }
  }, [able])

  // The bar at the top wears the ink of whatever depth it is over.
  useEffect(() => {
    window.dispatchEvent(new Event('ground'))
  }, [at])

  if (!able || failed) return <Hero />

  const jump = (i: number) => {
    const from = root.current!.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: from + (FIRST + i * STEP) * canvas.current!.clientHeight })
  }
  const ink = at.stop < 0 ? (at.under || night ? '#ffffff' : '#10121c') : INK[Math.min(at.stop, 7)]

  return (
    <section
      id="top"
      ref={root}
      className="dive"
      style={{ height: `${(LENGTH + 1) * 100}svh` }}
      data-visit="Start"
    >
      <div
        className="dive-view"
        data-bar="clear"
        data-night={night ? '' : undefined}
        style={{ '--ink-now': ink, color: ink } as CSSProperties}
      >
        <canvas ref={canvas} data-ready={ready ? '' : undefined} aria-hidden="true" />

        <h1 className="sr-only" tabIndex={-1}>
          {meta.name}, {meta.role}
        </h1>
        <div className="dive-intro" data-on={at.intro ? '' : undefined}>
          <p className="dive-above">{hero.above}</p>
          <div className="dive-foot">
            <p>{hero.who}</p>
            <p>{hero.now}</p>
            <p className="dive-hint">{hero.dive}</p>
          </div>
        </div>
        <p className="dive-below display" data-on={at.deep ? '' : undefined}>
          {hero.below}
        </p>

        <ol className="dive-stops">
          {PROJECTS.map((p, i) => (
            <li
              key={p.id}
              data-at={at.stop === i ? 'on' : at.stop > i ? 'past' : 'next'}
              style={
                {
                  color: INK[i],
                  '--fg': INK[i],
                  '--bg': WATER[i],
                  '--long': Math.max(...p.title.split(' ').map((w) => w.length)),
                } as CSSProperties
              }
            >
              <h2 className="display">
                <span>{p.title}</span>
              </h2>
              <p>
                <span>{p.kind}</span>
              </p>
              <a href={`/work/${p.id}`} onClick={follow(p.bg)} tabIndex={at.stop === i ? 0 : -1}>
                {work.moreLabel}
                <span className="sr-only">: {p.title}</span>
              </a>
            </li>
          ))}
        </ol>

        <nav
          className="dive-rail"
          aria-label={hero.railLabel}
          data-on={at.stop >= 0 ? '' : undefined}
        >
          {PROJECTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-current={at.stop === i ? 'step' : undefined}
              onClick={() => jump(i)}
            >
              <span>{p.title}</span>
              <i />
            </button>
          ))}
        </nav>
        <div className="dive-dark" style={{ opacity: at.dark }} aria-hidden="true" />
      </div>
    </section>
  )
}
