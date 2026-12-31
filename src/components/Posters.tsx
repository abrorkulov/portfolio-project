import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { PROJECTS } from '../data/projects'
import { work } from '../data/site'
import { follow } from '../lib/router'
import { PARTS, SKINS } from '../lib/goblin'
import { Disc } from './Disc'

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const polar = (r: number, turn: number) =>
  `${(150 + r * Math.sin(turn * Math.PI * 2)).toFixed(1)} ${(190 - r * Math.cos(turn * Math.PI * 2)).toFixed(1)}`
const arc = (r: number, a: number, b: number) =>
  `M${polar(r, a)}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${polar(r, b)}`

const skin = SKINS[0]

/** One drawing per project, each made of the thing the project is about. 300×400, flat. */
const ART: Record<string, ReactNode> = {
  bandpen: (
    <>
      {range(9).map((i) => (
        <path key={i} d={`M0 ${52 + i * 34}H300`} stroke="#d9d3c0" strokeWidth="1.5" />
      ))}
      <path d="M44 0V400" stroke="#eab4b0" strokeWidth="2" />
      <path
        className="art-draw"
        pathLength="1"
        d="M62 188C84 196 104 222 118 258C146 170 190 108 262 62"
        fill="none"
        stroke="#c8252c"
        strokeWidth="26"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  goblin: (
    <g transform="translate(-54 -26) scale(2.04)" strokeLinejoin="round" strokeLinecap="round">
      <g stroke="#1e1b18" strokeWidth="4">
        <path d={PARTS.earL} fill={skin.body} />
        <path d={PARTS.earR} fill={skin.body} />
        <path d={PARTS.tuft} fill={skin.dark} />
        <path d={PARTS.head} fill={skin.body} />
      </g>
      {[77, 123].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="80" rx="17" ry="18" fill="#fbf3d6" stroke="#1e1b18" strokeWidth="4" />
          <g className="art-eye">
            <circle cx={x} cy="81" r="7.2" fill="#1e1b18" />
            <circle cx={x + 2.4} cy="78.200" r="2.2" fill="#fff" />
          </g>
        </g>
      ))}
      <path d="M92 72 60 54M108 72l32-18" stroke="#1e1b18" strokeWidth="8" />
      <path
        d="M82 118 86 105 91 116ZM109 116 114 105 118 118Z"
        fill="#f7eed2"
        stroke="#1e1b18"
        strokeWidth="2.600"
      />
      <path d="M74 122Q100 108 126 122" fill="none" stroke="#1e1b18" strokeWidth="4" />
      <ellipse
        cx="100"
        cy="100"
        rx="10"
        ry="7.500"
        fill={skin.dark}
        stroke="#1e1b18"
        strokeWidth="2.600"
      />
    </g>
  ),
  shtat: (
    <>
      <g className="art-turn" fill="none" strokeWidth="38">
        {range(5).map((i) => (
          <path
            key={i}
            d={arc(108, (i - 2) * 0.134 - 0.058, (i - 2) * 0.134 + 0.058)}
            stroke={i === 3 ? '#ffb75c' : '#f6ead9'}
          />
        ))}
      </g>
      <circle cx="150" cy="190" r="34" fill="#f6ead9" />
    </>
  ),
  rosa: (
    <>
      {[128, 98, 70].map((rx, i) => (
        <ellipse
          key={rx}
          cx="150"
          cy="290"
          rx={rx}
          ry={rx * 0.3}
          fill="none"
          stroke="#8fbdb1"
          strokeWidth={5 - i}
        />
      ))}
      <g className="art-drop">
        <path d="M150 42S78 128 78 178A72 72 0 0 0 222 178C222 128 150 42 150 42Z" fill="#2d6a5f" />
        <path
          d="M112 184A40 40 0 0 0 142 220"
          fill="none"
          stroke="#cfe5df"
          strokeWidth="13"
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  hours: (
    <g>
      {range(24).map((i) => (
        <path
          key={i}
          d={`M${polar(i % 6 ? 126 : 120, i / 24)}L${polar(134, i / 24)}`}
          stroke={i % 6 ? '#3f656d' : '#f0e4cd'}
          strokeWidth="4"
        />
      ))}
      <circle cx="150" cy="190" r="92" fill="none" stroke="#28474e" strokeWidth="34" />
      <g className="art-turn" fill="none" strokeWidth="34">
        <path d={arc(92, 0.33, 0.45)} stroke="#f2a65e" />
        <path d={arc(92, 0.45, 0.52)} stroke="#7fc8b4" />
        <path d={arc(92, 0.56, 0.73)} stroke="#e5745e" />
        <path d={arc(92, 0.76, 0.86)} stroke="#8fa8f0" />
      </g>
      <path
        d={`M${polar(66, 0.86)}L${polar(116, 0.86)}`}
        stroke="#f0e4cd"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </g>
  ),
  birkun: (
    <g className="art-roll">
      <svg x="-34" y="4" width="330" height="330" viewBox="0 0 200 200">
        <Disc kind="bread" bare />
      </svg>
    </g>
  ),
  hamshira: (
    <>
      <path
        className="art-draw"
        pathLength="1"
        d="M58 300C58 214 150 262 150 176"
        fill="none"
        stroke="#bfe3df"
        strokeWidth="7"
      />
      <path d="M36 300 58 278 80 300V336H36Z" fill="#d9481f" />
      <g className="art-pulse" stroke="#e3f4f2" strokeWidth="40" strokeLinecap="round">
        <path d="M166 62V174M117.500 90 214.500 146M117.500 146 214.500 90" />
      </g>
    </>
  ),
  spectator: (
    <>
      <path
        d="M18 190Q150 58 282 190Q150 322 18 190Z"
        fill="none"
        stroke="#e8b765"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <g className="art-eye art-eye-big">
        <circle cx="150" cy="190" r="50" fill="#e8b765" />
        <circle cx="150" cy="190" r="22" fill="#0b0f16" />
      </g>
      <path className="art-glitch" d="M196 128H300V142H196ZM0 236H92V246H0Z" fill="#c75c50" />
    </>
  ),
}

/** The way into everything: eight posters on the wall. Anything with eyes watches the pointer. */
export default function Posters() {
  const look = (event: PointerEvent<HTMLElement>) => {
    const el = event.currentTarget
    el.style.setProperty('--px', ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3))
    el.style.setProperty('--py', ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3))
  }
  return (
    <header className="wall" data-bar data-visit="Start" onPointerMove={look}>
      <h1 className="display" tabIndex={-1}>
        {work.title}
      </h1>
      <p>{work.lead}</p>
      <ul>
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <a
              href={`/work/${p.id}`}
              className={`poster poster-${p.id}`}
              style={{ '--bg': p.bg, '--fg': p.fg } as CSSProperties}
              onClick={follow(p.bg)}
            >
              <svg viewBox="0 0 300 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                {ART[p.id]}
              </svg>
              <b>{p.title}</b>
              <span>{p.kind}</span>
            </a>
          </li>
        ))}
      </ul>
    </header>
  )
}
