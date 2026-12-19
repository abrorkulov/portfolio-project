import { useEffect, useRef } from 'react'
import BrandIcon from './BrandIcon'
import { Rise } from './Chrome'
import { useMagnet } from '../lib/hooks'
import { Arrow } from './Work'
import { onScrollFrame } from '../lib/motion'
import { prefersReducedMotion } from '../lib/env'
import { useNow } from '../lib/useNow'
import { about, contact, meta, socials, stack } from '../data/site'
import type { Social } from '../data/site'

/** A paragraph that lights up word by word as it scrolls through the screen. */
function ScrollLit({ text }: { text: string }) {
  const host = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = host.current
    if (!el) return
    const words = [...el.querySelectorAll<HTMLElement>('span')]
    if (prefersReducedMotion()) {
      words.forEach((w) => (w.dataset.lit = ''))
      return
    }
    return onScrollFrame(() => {
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      // Starts when the top passes 85% of the screen, done when the bottom passes 45%.
      const t = (vh * 0.85 - rect.top) / (rect.height + vh * 0.4)
      const lit = Math.round(Math.min(1, Math.max(0, t)) * words.length)
      words.forEach((w, i) => {
        if (i < lit) w.dataset.lit = ''
        else delete w.dataset.lit
      })
    })
  }, [])
  return (
    <p ref={host} className="lit" aria-label={text}>
      {text.split(' ').map((word, i) => (
        <span key={i} aria-hidden="true">
          {word}{' '}
        </span>
      ))}
    </p>
  )
}

export function About() {
  return (
    <section id="about" className="section">
      <header className="head">
        <p className="eyebrow" data-reveal>
          {about.title}
        </p>
      </header>
      <ScrollLit text={`${about.lead} ${about.body}`} />
      <dl className="facts">
        {about.spec.map((row, i) => (
          <div
            key={row.key}
            className="fact"
            data-reveal
            style={{ '--d': `${i * 70}ms` } as React.CSSProperties}
          >
            <dt>{row.key}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
        <div
          className="fact fact-wide"
          data-reveal
          style={{ '--d': '350ms' } as React.CSSProperties}
        >
          <dt>{about.workTitle}</dt>
          <dd>{about.work}</dd>
        </div>
      </dl>
    </section>
  )
}

/**
 * The layers from the screen down to the metal. The further down, the more the type
 * looks like what a machine prints, and a line on the left fills as you scroll past.
 */
export function Stack() {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const el = list.current
    if (!el) return
    return onScrollFrame(() => {
      const rect = el.getBoundingClientRect()
      const t = (window.innerHeight * 0.6 - rect.top) / rect.height
      el.style.setProperty('--depth', Math.min(1, Math.max(0, t)).toFixed(3))
    })
  }, [])

  return (
    <section id="stack" className="section">
      <header className="head">
        <p className="eyebrow" data-reveal>
          {stack.title}
        </p>
        <Rise text={stack.lead} className="head-title head-mid" />
      </header>
      <div className="depth">
        <span className="depth-end">{stack.top}</span>
        <ol ref={list} className="layers">
          {stack.layers.map((layer, i) => (
            <li
              key={layer.title}
              data-reveal
              data-machine={i >= 4 ? '' : undefined}
              style={{ '--d': `${i * 50}ms` } as React.CSSProperties}
            >
              <b>{layer.title}</b>
              <ul className="tags">
                {layer.tools.split(', ').map((tool) => (
                  <li key={tool}>{tool}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <span className="depth-end">{stack.bottom}</span>
      </div>
    </section>
  )
}

function SocialButton({ social, primary }: { social: Social; primary: boolean }) {
  const ref = useMagnet<HTMLAnchorElement>(0.25)
  return (
    <a
      ref={ref}
      className={primary ? 'social is-primary' : 'social'}
      href={social.href}
      target="_blank"
      rel="noreferrer"
    >
      <BrandIcon id={social.id} className="social-icon" />
      <span className="social-text">
        <b>{social.label}</b>
        <span>{social.handle}</span>
      </span>
      <Arrow />
    </a>
  )
}

export function Contact({ cracked }: { cracked: boolean }) {
  const { time, sky } = useNow()
  return (
    <section id="contact" className="section contact">
      <p className="eyebrow" data-reveal>
        {cracked ? contact.crackedNote : contact.note}
      </p>
      <Rise
        key={cracked ? 'cracked' : 'plain'}
        text={cracked ? contact.crackedTitle : contact.title}
        className="contact-title"
      />
      <div className="socials">
        {socials.map((social, i) => (
          <SocialButton key={social.id} social={social} primary={i === 0} />
        ))}
      </div>
      <footer className="foot">
        <p>
          {contact.now}
          {time ? ` ${time}` : ''}
          {sky ? `, ${sky}` : ''}
        </p>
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
  )
}
