import { useState } from 'react'
import Gallery from '../components/Gallery'
import { bandpenPage as page } from '../data/pages'
import { bandpen } from '../data/site'
import type { Entry } from '../data/projects'
import { Cover, Ending, Points, Spread } from './parts'

/** To the nearest half, and a quarter goes up: round_band() on the server. */
const round = (x: number) => Math.floor(x * 2 + 0.5) / 2
const show = (x: number) => x.toFixed(1)

function Examiner() {
  const [bands, setBands] = useState([7, 6, 6, 6])
  const mean = bands.reduce((a, b) => a + b, 0) / bands.length
  const band = round(mean)
  let low = round(mean - 0.25)
  const high = round(mean + 0.25)
  if (low === high) low = round(low - 0.5)
  const set = (i: number, by: number) =>
    setBands(bands.map((b, j) => (i === j ? Math.max(0, Math.min(9, b + by)) : b)))
  return (
    <div className="examiner">
      <ul>
        {page.criteria.map((name, i) => (
          <li key={name}>
            <span>{name}</span>
            <button type="button" aria-label={`Lower ${name}`} onClick={() => set(i, -1)}>
              −
            </button>
            <b>{bands[i]}</b>
            <button type="button" aria-label={`Raise ${name}`} onClick={() => set(i, 1)}>
              +
            </button>
            <i style={{ transform: `scaleX(${bands[i] / 9})` }} />
          </li>
        ))}
      </ul>
      <p className="stamp" key={show(band)} aria-live="polite">
        <span>{page.band}</span> {show(band)}
      </p>
      <p className="examiner-range">
        {page.range}: {show(low)}–{show(high)}
      </p>
    </div>
  )
}

export default function BandPenPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project}>
        <svg className="pen-loop" viewBox="0 0 640 260" aria-hidden="true">
          <path
            pathLength="1"
            d="M560 60C440 6 150 10 58 92C-12 156 80 238 300 240C500 242 640 184 612 108C590 50 430 28 300 40"
          />
        </svg>
        <p className="pen-words">{page.scribble}</p>
      </Cover>
      <Spread id="desk" bg="#11163a" fg="#ffffff" title={page.desk} text={page.deskText}>
        <Gallery title={bandpen.title} photos={bandpen.gallery} />
      </Spread>
      <Spread id="examiner" bg="#fbf4e2" fg="#11163a" title={page.teacher} text={page.teacherText}>
        <Examiner />
        <Points points={page.points} />
      </Spread>
      <Ending project={project} />
    </>
  )
}
