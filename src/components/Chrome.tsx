import { useEffect, useRef, useState } from 'react'
import { onScrollFrame } from '../lib/motion'
import { meta, nav, socials } from '../data/site'

/** The floating bar: name, sections (current one marked), and the fastest way to reach him. */
export function Nav() {
  const [current, setCurrent] = useState('')
  const [solid, setSolid] = useState(false)

  useEffect(() => onScrollFrame(() => setSolid(window.scrollY > 40)), [])

  useEffect(() => {
    const sections = nav
      .map(({ href }) => document.getElementById(href.slice(1)))
      .filter((el): el is HTMLElement => el !== null)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id)
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    sections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const telegram = socials.find((s) => s.id === 'telegram')

  return (
    <header className={solid ? 'nav is-solid' : 'nav'}>
      <a className="nav-name" href="#top" aria-label={`${meta.name}, back to top`}>
        <span className="nav-mark" aria-hidden="true">
          JA
        </span>
        <span className="nav-full">{meta.name}</span>
      </a>
      <nav className="nav-links" aria-label="Sections">
        {nav.map((item) => (
          <a
            key={item.href}
            href={item.href}
            aria-current={current === item.href.slice(1) ? 'location' : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>
      {telegram ? (
        <a className="nav-cta" href={telegram.href} target="_blank" rel="noreferrer">
          Write to me
        </a>
      ) : null}
    </header>
  )
}

/**
 * A dot that is the pointer and a ring that follows it a little late. The ring grows
 * over anything clickable and shows a word over things marked `data-cursor`.
 * Fine pointers only; touch devices keep their own.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState('')

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    document.documentElement.classList.add('has-cursor')
    const target = { x: -100, y: -100 }
    const pos = { x: -100, y: -100 }
    let raf = 0
    const frame = () => {
      pos.x += (target.x - pos.x) * 0.18
      pos.y += (target.y - pos.y) * 0.18
      ring.current?.style.setProperty('transform', `translate(${pos.x}px, ${pos.y}px)`)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const onMove = (event: PointerEvent) => {
      target.x = event.clientX
      target.y = event.clientY
      dot.current?.style.setProperty('transform', `translate(${target.x}px, ${target.y}px)`)
      const el = event.target as Element | null
      const labelled = el?.closest?.('[data-cursor]')
      const clickable = el?.closest?.('a, button, input, [role="button"]')
      const mode = labelled ? 'label' : clickable ? 'link' : ''
      if (ring.current) ring.current.dataset.mode = mode
      setLabel(labelled?.getAttribute('data-cursor') ?? '')
    }
    const onLeave = () => {
      target.x = -100
      target.y = -100
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [])

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span>{label}</span>
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  )
}

/** Splits a heading into words that rise into place one after another once revealed. */
export function Rise({
  text,
  as: Tag = 'h2',
  className,
}: {
  text: string
  as?: 'h2' | 'h3' | 'p'
  className?: string
}) {
  const words = text.split(' ')
  return (
    <Tag className={`rise ${className ?? ''}`} data-reveal aria-label={text}>
      {words.map((word, i) => (
        <span key={i} className="rise-w" aria-hidden="true">
          <span style={{ '--i': i } as React.CSSProperties}>{word}</span>
        </span>
      ))}
    </Tag>
  )
}
