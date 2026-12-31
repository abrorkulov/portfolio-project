import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import Dial from './Dial'
import Goblin from './Goblin'
import type { Look, Order } from './Goblin'
import { SKINS, nextHat } from '../lib/goblin'
import { GROUND, layersOf } from '../lib/discs'
import type { DiscKind } from '../lib/discs'
import { prefersReducedMotion } from '../lib/env'
import { fillFrom } from '../lib/fill'
import { also, bandpen, birkun, goblin, hours, rosa, shtat, work } from '../data/site'
import type { Photo, Project } from '../data/site'

const SWIPE_PX = 40
const WIPE_MS = 520

export function Arrow() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="arrow">
      <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

/** True from the first time the element is properly on screen. */
function useSeen<T extends HTMLElement>(threshold = 0.45) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setSeen(true)
        watch.disconnect()
      },
      { threshold },
    )
    watch.observe(el)
    return () => watch.disconnect()
  }, [threshold])
  return [ref, seen] as const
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

/** Everything a panel says about a project, in the same order each time. */
function Facts({ project, children }: { project: Project; children?: ReactNode }) {
  return (
    <div className="facts">
      <p className="facts-kind">{project.kind}</p>
      <p>{project.summary}</p>
      <p className="facts-stack">{project.stack}</p>
      {children}
      <a className="source" href={project.repo} target="_blank" rel="noreferrer">
        {work.sourceLabel}
        <Arrow />
      </a>
    </div>
  )
}

function Panel({
  id,
  name,
  project,
  style,
  children,
}: {
  id: string
  /** What the Daily Hours dial and the goblin call this place. */
  name: string
  project: Project
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <article id={id} className={`panel panel-${id}`} data-bar data-visit={name} style={style}>
      <h3 className="panel-title">{project.title}</h3>
      {children}
    </article>
  )
}

/** The essay is marked one mistake at a time; each mark then explains itself when pressed. */
function BandPen() {
  const [ref, seen] = useSeen<HTMLDivElement>()
  const [open, setOpen] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const { sheet } = bandpen
  let mark = -1
  return (
    <Panel id="bandpen" name="BandPen" project={bandpen}>
      <div className="panel-scene" ref={ref}>
        <div className={seen ? 'sheet is-marked' : 'sheet'} key={round}>
          <p className="sheet-title">{sheet.title}</p>
          <p className="sheet-text">
            {sheet.text.map((part, i) => {
              if (typeof part === 'string') return <span key={i}>{part}</span>
              mark += 1
              const at = mark
              return (
                <button
                  key={i}
                  type="button"
                  className="mark"
                  style={{ '--i': at } as CSSProperties}
                  aria-pressed={open === i}
                  aria-label={`${part.was}. Correction: ${part.now}`}
                  onClick={() => setOpen(open === i ? null : i)}
                >
                  <span className="mark-now">{part.now}</span>
                  {part.was}
                  <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                    <path
                      d="M0 5Q4 0 8 4T17 4T26 4T35 4T44 4T53 4T62 4T71 4T80 4T89 4T100 3"
                      pathLength="1"
                    />
                  </svg>
                </button>
              )
            })}
          </p>
          <p className="sheet-note" aria-live="polite">
            {open === null ? sheet.ask : (sheet.text[open] as { why: string }).why}
          </p>
          <button
            type="button"
            className="sheet-again"
            onClick={() => {
              setOpen(null)
              setRound(round + 1)
            }}
          >
            {sheet.again}
          </button>
        </div>
      </div>
      <Facts project={bandpen} />
      <Gallery title={bandpen.title} photos={bandpen.gallery} />
    </Panel>
  )
}

type PetProps = {
  look: Look
  setLook: (look: Look) => void
  loose: boolean
  setLoose: (loose: boolean) => void
}

function DesktopGoblin({ look, setLook, loose, setLoose }: PetProps) {
  const desk = useRef<HTMLDivElement>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const send = (index: number) => {
    const box = desk.current
    const icon = box?.querySelectorAll('.file')[index]
    if (!box || !icon) return
    const a = box.getBoundingClientRect()
    const b = icon.getBoundingClientRect()
    setOrder({
      id: Date.now(),
      x: (b.left + b.width / 2 - a.left) / a.width,
      says: goblin.files[index].says,
    })
  }
  return (
    <Panel id="goblin" name="Goblin" project={goblin}>
      <div className="desk" ref={desk}>
        <ul className="files">
          {goblin.files.map((file, i) => (
            <li key={file.name}>
              <button type="button" className="file" onClick={() => send(i)} disabled={loose}>
                <svg viewBox="0 0 48 40" aria-hidden="true">
                  {i === 0 ? (
                    <path d="M3 8h15l4 5h23v24H3z" />
                  ) : (
                    <path d="M12 2h17l9 9v27H12zM29 2v9h9M18 19h14M18 26h14M18 32h9" />
                  )}
                </svg>
                {file.name}
              </button>
            </li>
          ))}
        </ul>
        {loose ? (
          <p className="desk-empty">{goblin.away}</p>
        ) : (
          <Goblin look={look} size={170} order={order} />
        )}
        <div className="taskbar" aria-hidden="true" />
      </div>
      <Facts project={goblin}>
        <p className="buttons">
          <button type="button" className="button is-main" onClick={() => setLoose(!loose)}>
            {loose ? goblin.back : goblin.out}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => setLook({ ...look, hat: nextHat(look.hat) })}
          >
            {goblin.hat}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => setLook({ ...look, skin: (look.skin + 1) % SKINS.length })}
          >
            {goblin.skin}
          </button>
        </p>
      </Facts>
    </Panel>
  )
}

/** The hall, and the desks you can walk up to. Pictures are the app's own renders. */
function Shtat() {
  const [at, setAt] = useState<string>('hall')
  const [ref, seen] = useSeen<HTMLDivElement>(0.2)
  const role = shtat.roles.find((r) => r.id === at)
  return (
    <Panel id="shtat" name="Shtat" project={shtat}>
      <div className="hall" ref={ref} data-at={role ? 'desk' : 'hall'}>
        <div className="hall-frame">
          {seen
            ? ['hall', ...shtat.roles.map((r) => r.id)].map((id) => (
                <img
                  key={id}
                  src={`/work/shtat/${id}.webp`}
                  alt={
                    id === at
                      ? role
                        ? `${role.title} at a desk in front of a screen`
                        : 'A round 3D hall with employees at their desks'
                      : ''
                  }
                  className={id === 'hall' ? 'hall-wide' : 'hall-desk'}
                  data-on={id === at ? '' : undefined}
                  width={1600}
                  height={800}
                  decoding="async"
                />
              ))
            : null}
        </div>
        <div className="hall-bar">
          <div className="buttons">
            <button
              type="button"
              className="button"
              aria-pressed={!role}
              onClick={() => setAt('hall')}
            >
              {shtat.hall}
            </button>
            {shtat.roles.map((r) => (
              <button
                key={r.id}
                type="button"
                className="button"
                aria-pressed={at === r.id}
                onClick={() => setAt(r.id)}
              >
                {r.title}
              </button>
            ))}
          </div>
          <p aria-live="polite">{role ? role.does : shtat.ask}</p>
        </div>
      </div>
      <Facts project={shtat} />
    </Panel>
  )
}

function Rosa() {
  const [line, setLine] = useState<number | null>(null)
  return (
    <Panel id="rosa" name="Rosa" project={rosa}>
      <div className="editor">
        <img
          src={rosa.shot}
          alt={rosa.shotAlt}
          width={1441}
          height={900}
          loading="lazy"
          decoding="async"
        />
        <div className="env">
          <p className="env-file">{rosa.env.file}</p>
          <ol onPointerLeave={() => setLine(null)}>
            {rosa.env.lines.map(([key, value], i) => (
              <li key={key}>
                <button
                  type="button"
                  data-open={line === i ? '' : undefined}
                  onPointerEnter={() => setLine(i)}
                  onFocus={() => setLine(i)}
                  onBlur={() => setLine(null)}
                  onClick={() => setLine(i)}
                >
                  <span>{key}=</span>
                  <span className="env-value">{value}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="env-note">{rosa.env.note}</p>
        </div>
      </div>
      <Facts project={rosa} />
    </Panel>
  )
}

function Hours() {
  return (
    <Panel id="hours" name="Daily Hours" project={hours}>
      <Dial />
      <Facts project={hours} />
    </Panel>
  )
}

function Disc({ kind }: { kind: DiscKind }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <clipPath id={`disc-${kind}`}>
        <circle cx="100" cy="100" r="100" />
      </clipPath>
      <g clipPath={`url(#disc-${kind})`}>
        {layersOf(kind).map((layer, i) => (
          <g
            key={i}
            className={layer.m ? `move-${layer.m}` : undefined}
            style={
              {
                transformOrigin: `${layer.at[0]}px ${layer.at[1]}px`,
                '--g': layer.g,
              } as CSSProperties
            }
          >
            {layer.shapes.map((s, j) => (
              <path
                key={j}
                d={s.d}
                fill={s.fill ?? 'none'}
                stroke={s.stroke}
                strokeWidth={s.w}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={s.o}
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  )
}

/** One profession at a time. The old disc rolls out, the new one rolls in, the ground follows. */
function BirKun() {
  const [day, setDay] = useState(0)
  const [gone, setGone] = useState<{ day: number; dir: 1 | -1 } | null>(null)
  const timer = useRef(0)
  const swipe = useRef<number | null>(null)
  const { days } = birkun
  const now = days[day]
  const ground = GROUND[now.disc]

  const go = (dir: 1 | -1) => {
    window.clearTimeout(timer.current)
    if (!prefersReducedMotion()) {
      setGone({ day, dir })
      timer.current = window.setTimeout(() => setGone(null), 900)
    }
    setDay((day + dir + days.length) % days.length)
  }
  // The bar at the top wears the colour of the panel under it.
  useEffect(() => {
    window.dispatchEvent(new Event('ground'))
  }, [day])

  return (
    <Panel
      id="birkun"
      name="BirKun"
      project={birkun}
      style={{ '--bg': ground.bg, '--fg': ground.ink } as CSSProperties}
    >
      <div
        className="wheelhouse"
        onPointerDown={(event) => {
          swipe.current = event.clientX
        }}
        onPointerUp={(event) => {
          const from = swipe.current
          swipe.current = null
          if (from === null) return
          if (event.clientX - from <= -SWIPE_PX) go(1)
          else if (event.clientX - from >= SWIPE_PX) go(-1)
        }}
        onPointerCancel={() => {
          swipe.current = null
        }}
      >
        <div className="discs">
          {gone ? (
            <div key={`out-${gone.day}`} className="disc is-out" data-dir={gone.dir}>
              <Disc kind={days[gone.day].disc} />
            </div>
          ) : null}
          <div key={`in-${day}`} className="disc is-in" data-dir={gone?.dir}>
            <Disc kind={now.disc} />
          </div>
        </div>
        <div className="day" aria-live="polite">
          <p className="day-name">{now.name}</p>
          <p>{now.job ? birkun.job : birkun.letter}</p>
        </div>
        <p className="buttons">
          <button type="button" className="button" onClick={() => go(-1)}>
            {birkun.prev}
          </button>
          <button type="button" className="button is-main" onClick={() => go(1)}>
            {birkun.next}
          </button>
        </p>
      </div>
      <Facts project={birkun} />
    </Panel>
  )
}

export default function Work(pet: PetProps) {
  const stack = useRef<HTMLDivElement>(null)

  // Each panel sticks once its bottom edge is on screen, and the next slides over it.
  // A panel taller than the window has to stick that much higher.
  useEffect(() => {
    const el = stack.current
    if (!el) return
    const panels = [...el.querySelectorAll<HTMLElement>('.panel')]
    const fit = () =>
      panels.forEach((panel) => {
        panel.style.top = `${Math.min(0, window.innerHeight - panel.offsetHeight)}px`
      })
    const watch = new ResizeObserver(fit)
    panels.forEach((panel) => watch.observe(panel))
    window.addEventListener('resize', fit)
    return () => {
      watch.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [])

  return (
    <section id="work" className="work">
      <header className="work-head" data-bar data-visit="Start">
        <h2 className="display">{work.title}</h2>
        <p>{work.lead}</p>
      </header>
      <div className="panels" ref={stack}>
        <BandPen />
        <DesktopGoblin {...pet} />
        <Shtat />
        <Rosa />
        <Hours />
        <BirKun />
      </div>
      <ul className="rows also" data-bar data-visit="Work">
        {also.map((item) => (
          <li key={item.title}>
            <a
              href={item.href}
              target="_blank"
              rel="noreferrer"
              onPointerEnter={fillFrom}
              onPointerLeave={fillFrom}
            >
              <b>{item.title}</b>
              <span>
                {item.does}
                <small>{item.stack}</small>
              </span>
              <Arrow />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
