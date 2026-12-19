import { useEffect, useRef } from 'react'
import BrandIcon from './BrandIcon'
import { Arrow } from './Work'
import { useNow } from '../lib/useNow'
import { about, contact, meta, socials, stack } from '../data/site'

export function About() {
  return (
    <section id="about" className="section">
      <header className="section-head">
        <h2>{about.title}</h2>
      </header>
      <div className="about">
        <p className="about-lead">{about.lead}</p>
        <p className="about-body">{about.body}</p>
        <dl className="spec">
          {about.spec.map((row) => (
            <div key={row.key}>
              <dt>{row.key}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="about-work">
          <h3>{about.workTitle}</h3>
          <p>{about.work}</p>
        </div>
      </div>
    </section>
  )
}

/**
 * The layers, top to bottom. They really are a sequence, by depth, so they are numbered.
 * The deeper the layer, the closer its type gets to what a machine would print. A marker
 * on the left descends with the scroll and lights the layer it has reached.
 */
export function Stack() {
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const el = list.current
    if (!el) return
    const rows = [...el.querySelectorAll<HTMLLIElement>('li')]
    let raf = 0
    const paint = () => {
      raf = 0
      const rect = el.getBoundingClientRect()
      // 0 when the list's top meets the middle of the screen, 1 when its bottom does.
      const mid = window.innerHeight * 0.55
      const t = Math.min(1, Math.max(0, (mid - rect.top) / rect.height))
      el.style.setProperty('--depth', String(t))
      const reached = Math.min(rows.length - 1, Math.floor(t * rows.length))
      rows.forEach((row, i) => {
        if (t > 0 && i === reached) row.dataset.reached = ''
        else delete row.dataset.reached
      })
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    paint()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <section id="stack" className="section">
      <header className="section-head">
        <h2>{stack.title}</h2>
        <p>{stack.lead}</p>
      </header>
      <ol ref={list} className="layers">
        {stack.layers.map((layer, i) => (
          <li key={layer.title} data-machine={i >= 4 ? '' : undefined}>
            <span className="layer-depth">{i + 1}</span>
            <b>{layer.title}</b>
            <span className="layer-tools">{layer.tools}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Contact({ cracked }: { cracked: boolean }) {
  const { time, sky } = useNow()
  return (
    <section id="contact" className="section contact">
      <h2 className="contact-title">{cracked ? contact.crackedTitle : contact.title}</h2>
      <p className="contact-note">{cracked ? contact.crackedNote : contact.note}</p>
      <ul className="socials">
        {socials.map((social) => (
          <li key={social.id}>
            <a href={social.href} target="_blank" rel="noreferrer">
              <BrandIcon id={social.id} className="social-icon" />
              <b>{social.label}</b>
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
  )
}
