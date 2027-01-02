import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import Dial from './Dial'
import { Disc } from './Disc'
import Edge from './Edge'
import Goblin from './Goblin'
import type { Look, Order } from './Goblin'
import { SKINS, nextHat } from '../lib/goblin'
import { GROUND } from '../lib/discs'
import { prefersReducedMotion } from '../lib/env'
import { follow } from '../lib/router'
import { PROJECTS } from '../data/projects'
import { bandpen, birkun, goblin, hours, rosa, shtat, work } from '../data/site'
import type { Project } from '../data/site'

const SWIPE_PX = 40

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

/** Everything a panel says about a project, in the same order each time. */
function Facts({ id, project, children }: { id: string; project: Project; children?: ReactNode }) {
  return (
    <div className="facts">
      <p className="facts-kind">{project.kind}</p>
      <p>{project.summary}</p>
      <p className="facts-stack">{project.stack}</p>
      {children}
      <p className="facts-links">
        <a
          className="more"
          href={`/work/${id}`}
          onClick={follow(PROJECTS.find((p) => p.id === id)?.bg)}
        >
          {work.moreLabel}
          <span className="sr-only">: {project.title}</span>
        </a>
        <a className="source" href={project.repo} target="_blank" rel="noreferrer">
          {work.sourceLabel}
          <Arrow />
        </a>
      </p>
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
      <Edge id={id} />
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
      <Facts id="bandpen" project={bandpen} />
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
      <Facts id="goblin" project={goblin}>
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
      <Facts id="shtat" project={shtat} />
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
          width={1440}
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
      <Facts id="rosa" project={rosa} />
    </Panel>
  )
}

function Hours() {
  return (
    <Panel id="hours" name="Daily Hours" project={hours}>
      <Dial />
      <Facts id="hours" project={hours} />
    </Panel>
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
      <Facts id="birkun" project={birkun} />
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
    <section id="try" className="work">
      <header className="try" data-bar data-visit="Start">
        <h2 className="display">{work.tryTitle}</h2>
        <div>
          <p>{work.tryLead}</p>
          <a className="more" href="/work" onClick={follow()}>
            {work.all}
          </a>
        </div>
      </header>
      <div className="panels" ref={stack}>
        <DesktopGoblin {...pet} />
        <Hours />
        <Rosa />
        <Shtat />
        <BirKun />
        <BandPen />
      </div>
    </section>
  )
}
