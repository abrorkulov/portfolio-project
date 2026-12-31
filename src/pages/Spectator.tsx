import { useEffect, useRef, useState } from 'react'
import { spectatorPage as page } from '../data/pages'
import type { Entry } from '../data/projects'
import { Cover, Ending, Spread } from './parts'

/** The eye from the app's icon. It follows the pointer and blinks on its own. */
function Eye() {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, (event.clientX - r.left - r.width / 2) / (r.width * 0.5)))
      const y = Math.max(-1, Math.min(1, (event.clientY - r.top - r.height / 2) / (r.height * 0.5)))
      el.style.setProperty('--px', x.toFixed(3))
      el.style.setProperty('--py', y.toFixed(3))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return (
    <svg ref={ref} className="big-eye" viewBox="0 0 1000 520" aria-hidden="true">
      <clipPath id="lids">
        <path className="lid" d="M20 260Q500 -190 980 260Q500 710 20 260Z" />
      </clipPath>
      <g clipPath="url(#lids)">
        <rect width="1000" height="520" fill="#1a2130" />
        <g className="iris">
          <circle cx="500" cy="260" r="170" fill="#e8b765" />
          <circle cx="500" cy="260" r="78" fill="#0b0f16" />
          <circle cx="548" cy="208" r="22" fill="#fff" />
        </g>
      </g>
      <path
        className="lid"
        d="M20 260Q500 -190 980 260Q500 710 20 260Z"
        fill="none"
        stroke="#e8b765"
        strokeWidth="16"
      />
    </svg>
  )
}

function Monitor() {
  const [on, setOn] = useState<string | null>(null)
  useEffect(() => {
    const key = (event: KeyboardEvent) => event.key === 'Escape' && setOn(null)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const effect = page.effects.find((e) => e.id === on)
  return (
    <div className="monitor-row">
      <div className="monitor">
        <button
          type="button"
          onClick={() => setOn(null)}
          aria-label="Close the prank"
          disabled={!on}
        >
          {effect ? (
            <img
              key={effect.id}
              src={`/work/spectator/${effect.id}.webp`}
              alt={`${effect.name}, a full-screen window`}
              width={1400}
              height={788}
            />
          ) : (
            <span>{page.idle}</span>
          )}
        </button>
      </div>
      <ul>
        {page.effects.map((e) => (
          <li key={e.id}>
            <button type="button" aria-pressed={on === e.id} onClick={() => setOn(e.id)}>
              {e.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function SpectatorPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project}>
        <Eye />
      </Cover>
      <Spread id="consent" bg="#e8b765" fg="#0b0f16" title={page.consent} text={page.consentText}>
        <img
          className="shot"
          src="/work/spectator/consent.webp"
          alt={page.consentAlt}
          width={900}
          height={944}
          loading="lazy"
        />
      </Spread>
      <Spread id="monitor" bg="#2a2145" fg="#ffffff" title={page.monitor} text={page.monitorText}>
        <Monitor />
      </Spread>
      <Spread id="studio" bg="#0b0f16" fg="#e8b765" title={page.studio}>
        <ol className="studio">
          {page.studioLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </Spread>
      <Ending project={project} />
    </>
  )
}
