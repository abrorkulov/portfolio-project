import { useEffect, useRef, useState } from 'react'
import { useNow } from '../lib/useNow'
import { follow } from '../lib/router'
import { meta, nav } from '../data/site'

/**
 * Name, the sections, and the time where the author is. The link for the section on
 * screen is marked, the bar wears the colour of the section under it, and a hairline along the bottom edge is how far down the page you are.
 */
export default function Header({ home }: { home: boolean }) {
  const { time } = useNow()
  const [current, setCurrent] = useState('')
  const bar = useRef<HTMLSpanElement>(null)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    let raf = 0
    // The bar takes the ground of whatever is under it. Panels slide over one another, so
    // the last one that covers the line is the one on top.
    const wear = () => {
      const el = root.current
      if (!el) return
      const line = el.offsetHeight / 2
      let under: Element | null = null
      document.querySelectorAll('[data-bar]').forEach((candidate) => {
        const { top, bottom } = candidate.getBoundingClientRect()
        if (top <= line && bottom > line) under = candidate
      })
      if (!under) return
      const { backgroundColor, color } = getComputedStyle(under)
      // Over the city there is no bar, only the words.
      const clear = (under as HTMLElement).dataset.bar === 'clear'
      el.style.backgroundColor = clear ? 'transparent' : backgroundColor
      el.dataset.clear = clear ? 'yes' : 'no'
      el.style.color = color
    }
    const paint = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? window.scrollY / max : 0
      bar.current?.style.setProperty('transform', `scaleX(${progress})`)
      wear()
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    paint()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('ground', schedule)
    // A ground that fades is only its final colour once it has finished.
    window.addEventListener('transitionend', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('ground', schedule)
      window.removeEventListener('transitionend', schedule)
    }
  }, [])

  useEffect(() => {
    if (!home) {
      setCurrent('')
      return
    }
    const sections = nav
      .filter(({ href }) => href[0] === '#')
      .map(({ href }) => document.getElementById(href.slice(1)))
      .filter((el): el is HTMLElement => el !== null)
    // A section counts as current once it crosses a line a third of the way down.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id)
        }
      },
      { rootMargin: '-33% 0px -66% 0px' },
    )
    sections.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [home])

  return (
    <header ref={root} className="bar">
      <a className="bar-name" href={home ? '#top' : '/'} onClick={home ? undefined : follow()}>
        {meta.name}
      </a>
      <nav className="bar-nav" aria-label="Sections">
        {nav.map((item) => (
          <a
            key={item.href}
            href={home || item.href[0] === '/' ? item.href : `/${item.href}`}
            onClick={home && item.href[0] === '#' ? undefined : follow()}
            aria-current={
              current === item.href.slice(1) || window.location.pathname === item.href
                ? 'location'
                : undefined
            }
          >
            {item.label}
          </a>
        ))}
      </nav>
      <p className="bar-time">{time ? `Tashkent ${time}` : 'Tashkent'}</p>
      <span ref={bar} className="bar-progress" aria-hidden="true" />
    </header>
  )
}
