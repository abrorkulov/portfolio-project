import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { PROJECTS } from '../data/projects'
import { hero, meta, work } from '../data/site'
import { prefersReducedMotion } from '../lib/env'
import { follow } from '../lib/router'
import type { City as Engine, Report } from './scene'
import { FIRST, LAMPS, LENGTH, STEP } from './plan'

const canFly = () => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

const START: Report = { stop: -1, intro: true, between: false, dark: 0 }

/**
 * The first screen: a town built like a circuit board, at night, and the flight over it. The scroll
 * is the camera. The words are ordinary HTML on top, so they can be read, found and clicked
 * without the picture.
 */
export default function City() {
  const [able] = useState(canFly)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [at, setAt] = useState<Report>(START)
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
      const [{ City: Scene }] = await Promise.all([
        import('./scene'),
        document.fonts.load('22px "IBM Plex Mono"').catch(() => null),
        document.fonts.load('700 40px "Caveat"').catch(() => null),
        document.fonts.load('800 40px "Anybody"').catch(() => null),
      ])
      if (gone) return
      const view = el.parentElement!
      engine = new Scene(el, setAt)
      const fit = () => engine?.resize(view.clientWidth, view.clientHeight)
      const read = (jump = false) =>
        engine?.scroll(Math.max(0, -host.getBoundingClientRect().top / view.clientHeight), jump)
      const onScroll = () => read()
      const onMove = (event: PointerEvent) =>
        engine?.point(
          (event.clientX / window.innerWidth) * 2 - 1,
          (event.clientY / window.innerHeight) * 2 - 1,
        )
      fit()
      read(true)
      if (prefersReducedMotion()) {
        // One frame of the lit town, and a new one when the window changes.
        const still = new ResizeObserver(() => {
          fit()
          engine?.settle(0, 12)
        })
        still.observe(view)
        off.push(() => still.disconnect())
        setReady(true)
        return
      }
      if (new URLSearchParams(window.location.search).has('still'))
        (window as unknown as { city: Engine }).city = engine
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
      const lost = (event: Event) => {
        event.preventDefault()
        setFailed(true)
      }
      el.addEventListener('webglcontextlost', lost)
      off.push(() => {
        size.disconnect()
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('pointermove', onMove)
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

  // The bar at the top wears the ink of whatever it is over.
  useEffect(() => {
    window.dispatchEvent(new Event('ground'))
  }, [at])

  const still = prefersReducedMotion()
  const flat = !able || failed

  const jump = (i: number) => {
    const from = root.current!.getBoundingClientRect().top + window.scrollY
    window.scrollTo({
      top: from + (FIRST + i * STEP) * root.current!.firstElementChild!.clientHeight,
    })
  }

  return (
    <section
      id="top"
      ref={root}
      className="city"
      data-still={still || flat ? '' : undefined}
      style={still || flat ? undefined : { height: `${(LENGTH + 1) * 100}svh` }}
      data-visit="Start"
    >
      <div className="city-view" data-bar="clear">
        {!flat && <canvas ref={canvas} data-ready={ready ? '' : undefined} aria-hidden="true" />}

        <h1 className={flat ? 'city-name display' : 'sr-only'} tabIndex={-1}>
          {flat ? 'Jahongir' : `${meta.name}, ${meta.role}`}
        </h1>
        <div className="city-intro" data-on={at.intro ? '' : undefined}>
          <p className="city-above">{hero.above}</p>
          <div className="city-foot">
            <p>{hero.who}</p>
            <p>{hero.now}</p>
            <p className="city-hint">{still || flat ? '' : hero.hint}</p>
          </div>
        </div>

        {!still && !flat && (
          <>
            <p className="city-below display" data-on={at.between ? '' : undefined}>
              {hero.below}
            </p>
            <ol className="city-stops">
              {PROJECTS.map((p, i) => (
                <li
                  key={p.id}
                  data-at={at.stop === i ? 'on' : at.stop > i ? 'past' : 'next'}
                  style={
                    {
                      '--lamp': LAMPS[i],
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
                  <a
                    href={`/work/${p.id}`}
                    onClick={follow(p.bg)}
                    tabIndex={at.stop === i ? 0 : -1}
                  >
                    {work.moreLabel}
                    <span className="sr-only">: {p.title}</span>
                  </a>
                </li>
              ))}
            </ol>
            <nav
              className="city-rail"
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
            <div className="city-dark" style={{ opacity: at.dark }} aria-hidden="true" />
          </>
        )}
      </div>
    </section>
  )
}
