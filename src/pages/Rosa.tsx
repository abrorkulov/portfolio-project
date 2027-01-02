import { useEffect, useState } from 'react'
import { rosaPage as page } from '../data/pages'
import { rosa } from '../data/site'
import type { Entry } from '../data/projects'
import { Cover, Ending, Points, Spread } from './parts'

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

/** A keyboard where only Rosa's keys are lit. The visitor's own keyboard plays it too. */
function Keyboard() {
  const [key, setKey] = useState('R')
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).tagName === 'INPUT') return
      const pressed = event.code.replace('Key', '')
      if (page.keys[pressed]) setKey(pressed)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
  return (
    <div className="keyboard">
      <p className="keyboard-says display" aria-live="polite">
        {page.keys[key]}
      </p>
      {ROWS.map((row) => (
        <div key={row} className="keyboard-row">
          {[...row].map((k) =>
            page.keys[k] ? (
              <button
                key={k}
                type="button"
                aria-pressed={k === key}
                aria-label={`Control, Alt, ${k}`}
                onClick={() => setKey(k)}
              >
                {k}
              </button>
            ) : (
              <span key={k}>{k}</span>
            ),
          )}
        </div>
      ))}
      <div className="keyboard-row">
        <span className="is-held">Ctrl</span>
        <span className="is-held">Alt</span>
        <span className="is-space" />
      </div>
    </div>
  )
}

function Terminals() {
  const [text, setText] = useState(page.start)
  return (
    <div className="terminals">
      {page.windows.map((name) => (
        <label key={name}>
          <span>{name}</span>
          <span className="terminal-line">
            PS&gt;
            <input
              value={text}
              maxLength={40}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-label={`Shared terminal in ${name}`}
              onChange={(event) => setText(event.target.value)}
            />
          </span>
        </label>
      ))}
    </div>
  )
}

export default function RosaPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project}>
        <svg className="big-drop" viewBox="0 0 400 520" aria-hidden="true">
          {[190, 146, 104].map((rx, i) => (
            <ellipse
              key={rx}
              className="ring"
              cx="200"
              cy="452"
              rx={rx}
              ry={rx * 0.26}
              style={{ animationDelay: `${i * 0.18}s` }}
            />
          ))}
          <g className="drop-fall">
            <path
              d="M200 20S84 168 84 252A116 116 0 0 0 316 252C316 168 200 20 200 20Z"
              fill="#2d6a5f"
            />
            <path
              d="M138 262A66 66 0 0 0 190 322"
              fill="none"
              stroke="#cfe5df"
              strokeWidth="20"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </Cover>
      <section className="shot-full" data-bar>
        <img src={rosa.shot} alt={rosa.shotAlt} width={1440} height={900} />
      </section>
      <Spread
        id="keyboard"
        bg="#12302c"
        fg="#cfe5df"
        title={page.keyboard}
        text={page.keyboardText}
      >
        <Keyboard />
      </Spread>
      <Spread
        id="terminal"
        bg="#e0785a"
        fg="#1c1310"
        title={page.terminal}
        text={page.terminalText}
      >
        <Terminals />
      </Spread>
      <section className="shot-full" data-bar>
        <img src={rosa.start} alt={rosa.startAlt} width={1440} height={900} loading="lazy" />
      </section>
      <Spread id="care" bg="#cfe5df" fg="#12302c" title="While you work">
        <Points points={page.points} />
      </Spread>
      <Ending project={project} />
    </>
  )
}
