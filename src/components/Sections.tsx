import { useEffect, useRef } from 'react'
import BrandIcon from './BrandIcon'
import { Arrow } from './Work'
import { fillFrom } from '../lib/fill'
import { LAYERS } from '../data/glyphs'
import { useNow } from '../lib/useNow'
import { prefersReducedMotion } from '../lib/env'
import Skyline from './Skyline'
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

  const descend = (i: number) => {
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
              <button type="button" onClick={() => descend(i)} tabIndex={-1} aria-hidden="true">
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

export function Contact({ cracked }: { cracked: boolean }) {
  const { time, sky } = useNow()
  return (
    <>
      <Skyline />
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
