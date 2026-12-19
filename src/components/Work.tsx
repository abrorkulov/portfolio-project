import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { prefersReducedMotion } from '../lib/env'
import { work } from '../data/site'
import type { Photo, Project } from '../data/site'

const SWIPE_PX = 40
const WIPE_MS = 520

export function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="arrow">
      <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/**
 * Screenshots, one at a time. The next one wipes in over the last from the side it
 * came from, so it is clear which way you went. The previous image stays underneath
 * until the wipe is done.
 */
function Gallery({ title, photos }: { title: string; photos: Photo[] }) {
  const [shown, setShown] = useState(0)
  const [under, setUnder] = useState<number | null>(null)
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const timer = useRef(0)
  const swipe = useRef<number | null>(null)
  const count = photos.length

  const go = (to: number, direction: 'next' | 'prev') => {
    const target = (to + count) % count
    if (target === shown) return
    window.clearTimeout(timer.current)
    if (!prefersReducedMotion()) {
      setUnder(shown)
      timer.current = window.setTimeout(() => setUnder(null), WIPE_MS)
    }
    setDir(direction)
    setShown(target)
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(shown + 1, 'next')
    if (event.key === 'ArrowLeft') go(shown - 1, 'prev')
  }

  const onPointerUp = (event: PointerEvent) => {
    const from = swipe.current
    swipe.current = null
    if (from === null) return
    const moved = event.clientX - from
    if (moved <= -SWIPE_PX) go(shown + 1, 'next')
    else if (moved >= SWIPE_PX) go(shown - 1, 'prev')
  }

  return (
    <figure className="gallery" aria-roledescription="carousel" aria-label={`${title} screenshots`}>
      <div
        className="gallery-frame"
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={(event) => {
          swipe.current = event.clientX
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current = null
        }}
      >
        {under !== null ? (
          <img
            className="gallery-under"
            src={photos[under].src}
            alt=""
            width={1280}
            height={800}
            draggable={false}
          />
        ) : null}
        <img
          key={shown}
          className="gallery-top"
          data-dir={under !== null ? dir : undefined}
          src={photos[shown].src}
          alt={photos[shown].alt}
          width={1280}
          height={800}
          decoding="async"
          draggable={false}
        />
      </div>
      <figcaption className="gallery-bar">
        <span className="gallery-caption" aria-live="polite">
          {photos[shown].caption}
        </span>
        <span className="gallery-count">
          {shown + 1} of {count}
        </span>
        <span className="gallery-buttons">
          <button
            type="button"
            onClick={() => go(shown - 1, 'prev')}
            aria-label="Previous screenshot"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
          <button type="button" onClick={() => go(shown + 1, 'next')} aria-label="Next screenshot">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </span>
      </figcaption>
      <div className="gallery-thumbs">
        {photos.map((photo, i) => (
          <button
            key={photo.src}
            type="button"
            aria-label={photo.caption}
            aria-pressed={i === shown}
            onClick={() => go(i, i > shown ? 'next' : 'prev')}
          >
            <img src={photo.src} alt="" width={1280} height={800} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
    </figure>
  )
}

function ProjectBlock({ project }: { project: Project }) {
  return (
    <article id={project.id} className="project">
      <header className="project-meta">
        <h3 className="project-title">{project.title}</h3>
        <p className="project-kind">{project.kind}</p>
        <p className="project-status">{project.status}</p>
        <ul className="project-stack" aria-label="Built with">
          {project.stack.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
        {project.live || project.repo ? (
          <p className="links">
            {project.live ? (
              <a href={project.live} target="_blank" rel="noreferrer">
                {work.liveLabel}
                <Arrow />
              </a>
            ) : null}
            {project.repo ? (
              <a href={project.repo} target="_blank" rel="noreferrer">
                {work.sourceLabel}
                <Arrow />
              </a>
            ) : null}
          </p>
        ) : null}
      </header>

      <div className="project-body">
        {project.gallery ? <Gallery title={project.title} photos={project.gallery} /> : null}
        {project.image ? (
          <img
            className="shot"
            src={project.image}
            alt={project.imageAlt ?? ''}
            width={1920}
            height={1080}
            loading="lazy"
            decoding="async"
          />
        ) : null}
        {project.roles ? (
          <div className="roles">
            <p className="roles-title">{work.rolesTitle}</p>
            <dl>
              {project.roles.map((role) => (
                <div key={role.name}>
                  <dt>{role.name}</dt>
                  <dd>{role.does}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
        <p className="project-summary">{project.summary}</p>
      </div>
    </article>
  )
}

export default function Work() {
  return (
    <>
      <section id="work" className="section">
        <header className="section-head">
          <h2>{work.title}</h2>
          <p>{work.lead}</p>
        </header>
        <div className="projects">
          {work.projects.map((project) => (
            <ProjectBlock key={project.id} project={project} />
          ))}
        </div>
      </section>

      <section id="also" className="section section-tight">
        <header className="section-head">
          <h2>{work.also.title}</h2>
        </header>
        <ul className="also">
          {work.also.items.map((item) => (
            <li key={item.title}>
              <a href={item.href} target="_blank" rel="noreferrer">
                <b>{item.title}</b>
                <span>{item.does}</span>
                <small>{item.stack}</small>
                <Arrow />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
