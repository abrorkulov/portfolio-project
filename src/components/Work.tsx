import { useEffect, useRef, useState } from 'react'
import { onScrollFrame } from '../lib/motion'
import { prefersReducedMotion } from '../lib/env'
import { Rise } from './Chrome'
import { stack, work } from '../data/site'
import type { Photo, Project } from '../data/site'

const SLIDE_MS = 3800

export function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="arrow">
      <path
        d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  )
}

/** Every tool on the stack, running past. */
export function Marquee() {
  const tools = stack.layers.flatMap((layer) => layer.tools.split(', ')).slice(0, 22)
  const row = (copy: number) => (
    <div className="marquee-row" aria-hidden={copy > 0}>
      {tools.map((tool) => (
        <span key={`${copy}-${tool}`} className="marquee-item">
          {tool}
          <i />
        </span>
      ))}
    </div>
  )
  return (
    <div className="marquee" role="presentation">
      <div className="marquee-track">
        {row(0)}
        {row(1)}
      </div>
    </div>
  )
}

/** A browser window around a screenshot, so it reads as a product, not a picture. */
function Frame({ address, children }: { address: string; children: React.ReactNode }) {
  return (
    <div className="frame">
      <div className="frame-bar">
        <span className="frame-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="frame-address">{address}</span>
      </div>
      <div className="frame-view">{children}</div>
    </div>
  )
}

/** Screenshots that play like stories: segments fill, the next one fades in. */
function Slides({ title, photos }: { title: string; photos: Photo[] }) {
  const [shown, setShown] = useState(0)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const playing = visible && !paused && !prefersReducedMotion()

  useEffect(() => {
    const el = host.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.4,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => setShown((i) => (i + 1) % photos.length), SLIDE_MS)
    return () => window.clearTimeout(id)
  }, [playing, shown, photos.length])

  return (
    <div
      ref={host}
      className="slides"
      data-playing={playing ? '' : undefined}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={`${title} screenshots`}
    >
      <div className="slides-view">
        {photos.map((photo, i) => (
          <img
            key={photo.src}
            src={photo.src}
            alt={i === shown ? photo.alt : ''}
            aria-hidden={i !== shown}
            data-on={i === shown ? '' : undefined}
            width={1280}
            height={800}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
        ))}
      </div>
      <div className="slides-bar">
        <div className="slides-segments">
          {photos.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              aria-label={photo.caption}
              aria-pressed={i === shown}
              data-state={i < shown ? 'done' : i === shown ? 'now' : 'next'}
              onClick={() => setShown(i)}
              style={{ '--ms': `${SLIDE_MS}ms` } as React.CSSProperties}
            >
              <i key={i === shown ? `on-${shown}` : 'off'} />
            </button>
          ))}
        </div>
        <p className="slides-caption" aria-live="polite">
          {photos[shown].caption}
        </p>
      </div>
    </div>
  )
}

function Card({ project, index }: { project: Project; index: number }) {
  const media = (() => {
    if (project.gallery) return <Slides title={project.title} photos={project.gallery} />
    if (project.image) {
      const img = (
        <img
          src={project.image}
          alt={project.imageAlt ?? ''}
          width={1920}
          height={1080}
          loading="lazy"
          decoding="async"
        />
      )
      return project.live ? (
        <a
          href={project.live}
          target="_blank"
          rel="noreferrer"
          data-cursor="Open"
          className="frame-link"
        >
          {img}
        </a>
      ) : (
        img
      )
    }
    if (project.roles) {
      return (
        <div className="roles">
          <p className="roles-title">{work.rolesTitle}</p>
          <ol>
            {project.roles.map((role, i) => (
              <li key={role.name} style={{ '--i': i } as React.CSSProperties}>
                <span className="roles-mark" aria-hidden="true">
                  {role.name[0]}
                </span>
                <span>
                  <b>{role.name}</b>
                  <span>{role.does}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )
    }
    return null
  })()

  return (
    <article
      id={project.id}
      className="card"
      style={{ '--tone': project.tone, '--n': index } as React.CSSProperties}
    >
      <div className="card-inner">
        <div className="card-text">
          <p className="card-status">
            <i aria-hidden="true" />
            {project.status}
          </p>
          <h3 className="card-title">{project.title}</h3>
          <p className="card-kind">{project.kind}</p>
          <p className="card-summary">{project.summary}</p>
          <ul className="tags" aria-label="Built with">
            {project.stack.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
          {project.live || project.repo ? (
            <p className="card-links">
              {project.live ? (
                <a className="btn btn-light" href={project.live} target="_blank" rel="noreferrer">
                  {work.liveLabel}
                  <Arrow />
                </a>
              ) : null}
              {project.repo ? (
                <a className="btn" href={project.repo} target="_blank" rel="noreferrer">
                  {work.sourceLabel}
                  <Arrow />
                </a>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="card-media">
          <Frame address={project.address}>{media}</Frame>
        </div>
      </div>
    </article>
  )
}

export default function Work() {
  const list = useRef<HTMLDivElement>(null)

  // As the next card slides over, the one beneath sinks back a little and dims.
  useEffect(() => {
    const el = list.current
    if (!el || prefersReducedMotion()) return
    const cards = [...el.querySelectorAll<HTMLElement>('.card')]
    return onScrollFrame(() => {
      cards.forEach((card, i) => {
        const next = cards[i + 1]
        if (!next) return
        const a = card.getBoundingClientRect()
        const b = next.getBoundingClientRect()
        const cover = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height))
        card.style.setProperty('--cover', cover.toFixed(3))
      })
    })
  }, [])

  return (
    <>
      <section id="work" className="section">
        <header className="head">
          <p className="eyebrow" data-reveal>
            {work.projects.length} products
          </p>
          <Rise text={work.title} className="head-title" />
          <p className="head-lead" data-reveal>
            {work.lead}
          </p>
        </header>
        <div ref={list} className="cards">
          {work.projects.map((project, i) => (
            <Card key={project.id} project={project} index={i} />
          ))}
        </div>
      </section>

      <section id="also" className="section">
        <header className="head head-row">
          <Rise text={work.also.title} className="head-title head-small" />
        </header>
        <ul className="also">
          {work.also.items.map((item, i) => (
            <li
              key={item.title}
              data-reveal
              style={{ '--d': `${i * 60}ms` } as React.CSSProperties}
            >
              <a href={item.href} target="_blank" rel="noreferrer">
                <b>{item.title}</b>
                <span className="also-does">{item.does}</span>
                <small>{item.stack}</small>
                <span className="also-go" aria-hidden="true">
                  <Arrow />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
