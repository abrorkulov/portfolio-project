import type { CSSProperties, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { PROJECTS } from '../data/projects'
import type { Entry } from '../data/projects'
import { common } from '../data/pages'
import { work } from '../data/site'
import { Arrow } from '../components/Work'
import { follow } from '../lib/router'

export const ground = (bg: string, fg: string) => ({ '--bg': bg, '--fg': fg }) as CSSProperties

/** The first screen of a page. The art is behind, the words stand where they always do. */
export function Cover({
  project,
  children,
  note,
  summary = project.summary,
}: {
  project: Entry
  children: ReactNode
  note?: string
  /** When the home page's words describe something only the home page does. */
  summary?: string
}) {
  return (
    <section
      className={`cover cover-${project.id}`}
      style={ground(project.bg, project.fg)}
      data-bar
      data-visit={project.title}
    >
      <div className="cover-art">{children}</div>
      <h1 className="display" tabIndex={-1}>
        {project.title}
      </h1>
      <div className="cover-foot">
        <p className="cover-kind">{project.kind}</p>
        <p>
          {summary} {note}
        </p>
        <p className="buttons">
          <a className="button is-main" href={project.repo} target="_blank" rel="noreferrer">
            {work.sourceLabel}
          </a>
          <a className="button" href="/#work" onClick={follow()}>
            {common.back}
          </a>
        </p>
      </div>
    </section>
  )
}

export function Spread({
  id,
  bg,
  fg,
  title,
  text,
  children,
  className = '',
}: {
  id: string
  bg: string
  fg: string
  title: string
  text?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`spread spread-${id} ${className}`} style={ground(bg, fg)} data-bar>
      <h2 className="display">{title}</h2>
      {text ? <p className="spread-text">{text}</p> : null}
      {children}
    </section>
  )
}

export function Points({ points }: { points: { title: string; text: string }[] }) {
  return (
    <ul className="points">
      {points.map((p) => (
        <li key={p.title}>
          <h3>{p.title}</h3>
          <p>{p.text}</p>
        </li>
      ))}
    </ul>
  )
}

/** What it is built with, and the way into the next project. */
export function Ending({ project }: { project: Entry }) {
  const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length]
  return (
    <>
      <section className="built" data-bar>
        <h2>{common.builtWith}</h2>
        <p className="display">{project.stack}</p>
        <a className="source" href={project.repo} target="_blank" rel="noreferrer">
          {work.sourceLabel}
          <Arrow />
        </a>
      </section>
      <a
        className="onward"
        href={`/work/${next.id}`}
        onClick={follow(next.bg)}
        style={ground(next.bg, next.fg)}
        data-bar
      >
        <span>{common.next}</span>
        <b className="display">{next.title}</b>
      </a>
    </>
  )
}

/** Which of `count` steps the pinned section has been scrolled to. */
export function useSteps(count: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const { top, height } = el.getBoundingClientRect()
      const t = -top / Math.max(1, height - window.innerHeight)
      setStep(Math.max(0, Math.min(count - 1, Math.floor(t * count))))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [count])
  useEffect(() => {
    window.dispatchEvent(new Event('ground'))
  }, [step])
  const jump = (i: number) => {
    const el = ref.current
    if (!el) return
    const from = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: from + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / count })
  }
  return { ref, step, jump }
}
