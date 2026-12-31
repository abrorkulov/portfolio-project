import { useEffect, useRef } from 'react'
import BrandIcon from './BrandIcon'
import { Arrow } from './Work'
import { fillFrom } from '../lib/fill'
import { LAYERS } from '../data/glyphs'
import { useNow } from '../lib/useNow'
import { prefersReducedMotion } from '../lib/env'
import { Water } from '../lib/water'
import { about, contact, meta, socials, stack } from '../data/site'

/** Runs `paint` at most once a frame while the page scrolls or resizes. */
function useScrollPaint(paint: () => void) {
  const latest = useRef(paint)
  latest.current = paint
  useEffect(() => {
    let raf = 0
    const run = () => {
      raf = 0
      latest.current()
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(run)
    }
    run()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
}

export function About() {
  const lead = useRef<HTMLParagraphElement>(null)
  // The second sentence does what it says: each word goes a step deeper as you scroll.
  useScrollPaint(() => {
    const el = lead.current
    if (!el) return
    const { top } = el.getBoundingClientRect()
    const t = (window.innerHeight * 0.75 - top) / (window.innerHeight * 0.6)
    el.style.setProperty('--dig', String(prefersReducedMotion() ? 1 : Math.min(1, Math.max(0, t))))
  })
  return (
    <section id="about" className="about" data-bar data-visit="About">
      <h2 className="sr-only">{about.title}</h2>
      <p ref={lead} className="about-lead display">
        {about.lead}{' '}
        <span className="dig">
          {about.dig.map((word, i) => (
            <span key={word} style={{ '--step': i + 1 } as React.CSSProperties}>
              {word}{' '}
            </span>
          ))}
        </span>
      </p>
      <div className="about-text">
        <p>{about.body}</p>
        <h3>{about.workTitle}</h3>
        <p>{about.work}</p>
      </div>
      <dl className="spec">
        {about.spec.map((row) => (
          <div key={row.key}>
            <dt>{row.key}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * Seven strata, from the screen down to the instruction, always filling one window between
 * them. The layer you have reached takes the room and the weight of the page flattens the
 * rest. The words are outlines, so they can be pressed as thin as a rule.
 */
export function Stack() {
  const root = useRef<HTMLElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const count = stack.layers.length

  useScrollPaint(() => {
    const el = root.current
    const rows = list.current?.children
    if (!el || !rows) return
    const { top, height } = el.getBoundingClientRect()
    const t = Math.min(1, Math.max(0, -top / (height - window.innerHeight))) * (count - 1)
    for (let i = 0; i < rows.length; i++) {
      const d = Math.max(0, 1 - Math.abs(t - i))
      const on = d * d * (3 - 2 * d)
      ;(rows[i] as HTMLElement).style.setProperty('--on', on.toFixed(3))
    }
  })

  const dive = (i: number) => {
    const el = root.current
    if (!el) return
    const from = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: from + ((el.offsetHeight - window.innerHeight) * i) / (count - 1) })
  }

  return (
    <section id="stack" ref={root} className="strata" data-visit="Stack">
      <h2 className="sr-only">{stack.title}</h2>
      <ol ref={list}>
        {stack.layers.map((layer, i) => {
          const glyph = LAYERS[layer.title]
          return (
            <li key={layer.title} data-bar={i === 0 ? '' : undefined}>
              <button type="button" onClick={() => dive(i)} tabIndex={-1} aria-hidden="true">
                <svg viewBox={`0 0 ${glyph.w} ${glyph.h}`} preserveAspectRatio="none">
                  <path d={glyph.d} fill="currentColor" />
                </svg>
              </button>
              <p>
                <b className="sr-only">{layer.title}: </b>
                {layer.tools}
              </p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** The way back up: the bottom of the page is dry land again, with the water behind it. */
function Shore() {
  const box = useRef<HTMLDivElement>(null)
  const bottle = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el || prefersReducedMotion()) return
    const water = new Water(70)
    let raf = 0
    let last = 0
    let seen = false
    const frame = (now: number) => {
      water.step(Math.min(0.05, (now - last) / 1000 || 0.016))
      last = now
      const { offsetWidth: w, offsetHeight: h } = el
      // The land is what gets clipped, so the line is water seen from below.
      el.style.clipPath = water.below(h * 0.45, w, h, 9)
      const i = Math.round((w < 760 ? 0.72 : 0.8) * (water.n - 1))
      const lean = water.at(i + 2, 9) - water.at(i - 2, 9)
      bottle.current?.style.setProperty('--dy', `${water.at(i, 9).toFixed(1)}px`)
      bottle.current?.style.setProperty('--lean', `${(lean * 0.8 - 14).toFixed(1)}deg`)
      raf = seen ? requestAnimationFrame(frame) : 0
    }
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen && !raf) raf = requestAnimationFrame(frame)
    })
    watch.observe(el)
    const move = (event: PointerEvent) => {
      if (!seen) return
      const rect = el.getBoundingClientRect()
      const off = Math.abs(event.clientY - rect.top - rect.height * 0.45)
      if (off < 140) water.push(event.clientX / rect.width, event.movementY * 0.12, 3)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [])
  return (
    <div className="shore">
      <div ref={box} aria-hidden="true" />
      <a
        ref={bottle}
        className="bottle"
        href={socials[0].href}
        target="_blank"
        rel="noreferrer"
        aria-label={contact.bottle}
      >
        <svg viewBox="0 0 220 84" aria-hidden="true">
          <path
            d="M150 22H188V62H150C140 62 136 76 122 76H26A22 22 0 0 1 4 54V30A22 22 0 0 1 26 8H122C136 8 140 22 150 22Z"
            fill="#9fafff"
          />
          <path
            className="letter"
            d="M30 24H112V60H30Z"
            fill="#fff"
            stroke="#10121c"
            strokeWidth="2.500"
          />
          <path
            className="letter"
            d="M30 24 71 46 112 24"
            fill="none"
            stroke="#10121c"
            strokeWidth="2.500"
            strokeLinejoin="round"
          />
          <path d="M184 26H212V58H184Z" fill="#c98a4b" stroke="#10121c" strokeWidth="2.500" />
          <path
            d="M150 22H188V62H150C140 62 136 76 122 76H26A22 22 0 0 1 4 54V30A22 22 0 0 1 26 8H122C136 8 140 22 150 22ZM22 20H104"
            fill="none"
            stroke="#10121c"
            strokeWidth="2.500"
            strokeLinecap="round"
          />
        </svg>
      </a>
    </div>
  )
}

export function Contact({ cracked }: { cracked: boolean }) {
  const { time, sky } = useNow()
  return (
    <>
      <Shore />
      <section id="contact" className="contact" data-bar data-visit="Contact">
        <h2 className="contact-title display">{cracked ? contact.crackedTitle : contact.title}</h2>
        <p className="contact-note">{cracked ? contact.crackedNote : contact.note}</p>
        <ul className="rows socials">
          {socials.map((social) => (
            <li key={social.id}>
              <a
                href={social.href}
                target="_blank"
                rel="noreferrer"
                onPointerEnter={fillFrom}
                onPointerLeave={fillFrom}
              >
                <b>
                  <BrandIcon id={social.id} className="social-icon" />
                  {social.label}
                </b>
                <span>{social.handle}</span>
                <Arrow />
              </a>
            </li>
          ))}
        </ul>
        <footer className="foot">
          <p>{time ? `${contact.now} ${time}${sky ? `, ${sky}` : ''}.` : ''}</p>
          <p>
            <a href={contact.source} target="_blank" rel="noreferrer">
              {contact.sourceLabel}
            </a>
          </p>
          <p>
            © {new Date().getFullYear()} {meta.name}
          </p>
        </footer>
      </section>
    </>
  )
}
