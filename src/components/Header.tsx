import { useEffect, useRef, useState } from 'react'
import { useNow } from '../lib/useNow'
import { meta, nav } from '../data/site'

/**
 * Name, the sections, and the time where the author is. The link for the section on
 * screen is marked, and a hairline along the bottom edge is how far down the page you are.
 */
export default function Header() {
  const { time } = useNow()
  const [current, setCurrent] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const bar = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let raf = 0
    const paint = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? window.scrollY / max : 0
      bar.current?.style.setProperty('transform', `scaleX(${progress})`)
      setScrolled(window.scrollY > 8)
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

  useEffect(() => {
    const sections = nav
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
  }, [])

  return (
    <header className={scrolled ? 'bar is-scrolled' : 'bar'}>
      <a className="bar-name" href="#top">
        {meta.name}
      </a>
      <nav className="bar-nav" aria-label="Sections">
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
      <p className="bar-time">{time ? `Tashkent ${time}` : 'Tashkent'}</p>
      <span ref={bar} className="bar-progress" aria-hidden="true" />
    </header>
  )
}
