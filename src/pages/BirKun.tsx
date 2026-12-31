import { useEffect, useRef } from 'react'
import { Disc } from '../components/Disc'
import { birkunPage as page, common } from '../data/pages'
import type { Entry } from '../data/projects'
import { prefersReducedMotion } from '../lib/env'
import { Cover, Ending, Spread, ground } from './parts'

/** A line of discs that rolls like wheels: they turn exactly as far as they travel. */
function Rolling() {
  const line = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = line.current
    if (!el || prefersReducedMotion()) return
    let raf = 0
    let last = 0
    let x = 0
    let push = 0
    let from = window.scrollY
    let seen = true
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      push += (window.scrollY - from) * 1.2
      from = window.scrollY
      push *= Math.exp(-dt * 4)
      const discs = el.children
      const size = (discs[0] as HTMLElement).offsetWidth
      const step = size * 1.06
      x += (46 + push * 4) * dt
      const total = step * discs.length
      for (let i = 0; i < discs.length; i++) {
        const at = ((((i * step - x) % total) + total) % total) - step
        const turn = (at / (Math.PI * size)) * 360
        ;(discs[i] as HTMLElement).style.transform = `translate3d(${at}px,0,0) rotate(${turn}deg)`
      }
      raf = seen ? requestAnimationFrame(frame) : 0
    }
    raf = requestAnimationFrame(frame)
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen && !raf) raf = requestAnimationFrame(frame)
    })
    watch.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
    }
  }, [])
  return (
    <div className="rolling" ref={line}>
      {page.discs.map((kind, i) => (
        <div key={kind} style={{ left: 0, transform: `translateX(${i * 106 - 20}%)` }}>
          <Disc kind={kind} />
        </div>
      ))}
    </div>
  )
}

export default function BirKunPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project} note={common.demo}>
        <Rolling />
      </Cover>
      <section className="ways">
        <div style={ground('#2b1a12', '#fff6e6')} data-bar>
          <h2 className="display">{page.pay}</h2>
          <p>{page.payText}</p>
          <div className="ways-disc">
            <Disc kind="horizon" />
          </div>
        </div>
        <div style={ground('#dda468', '#2b1a12')}>
          <h2 className="display">{page.paid}</h2>
          <p>{page.paidText}</p>
          <div className="ways-disc">
            <Disc kind="cup" />
          </div>
        </div>
      </section>
      <Spread id="screens" bg="#efe6d8" fg="#2b1a12" title={page.screens} text={page.screensText}>
        <ul className="phones" tabIndex={0} aria-label={page.screens}>
          {page.shots.map((shot) => (
            <li key={shot.id}>
              <img
                src={`/work/birkun/${shot.id}.webp`}
                alt={shot.alt}
                width={600}
                height={1299}
                loading="lazy"
                decoding="async"
              />
            </li>
          ))}
        </ul>
      </Spread>
      <Ending project={project} />
    </>
  )
}
