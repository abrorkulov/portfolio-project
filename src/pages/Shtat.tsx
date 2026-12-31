import { useState } from 'react'
import { common, shtatPage as page } from '../data/pages'
import type { Entry } from '../data/projects'
import { Cover, Ending, Spread, ground, useSteps } from './parts'

const FLOORS = ['a', 'b', 'c', 'a']

function Rooms() {
  const { ref, step, jump } = useSteps(page.list.length)
  const room = page.list[step]
  return (
    <section ref={ref} className="rooms" style={{ height: `${page.list.length * 70 + 60}vh` }}>
      <div className="rooms-view" style={ground(room.bg, '#f6ead9')} data-bar>
        <h2 className="display">{page.rooms}</h2>
        <ul>
          {page.list.map((item, i) => (
            <li key={item.id}>
              <button type="button" aria-pressed={i === step} onClick={() => jump(i)}>
                {item.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="rooms-frame">
          {page.list.map((item, i) => (
            <img
              key={item.id}
              src={`/work/shtat/app-${item.id}.webp`}
              alt={i === step ? `Shtat, the ${item.name} section` : ''}
              data-at={i === step ? 'on' : i < step ? 'past' : 'next'}
              width={1600}
              height={1000}
              loading={i > 1 ? 'lazy' : undefined}
              decoding="async"
            />
          ))}
        </div>
        <p aria-live="polite">{room.text}</p>
      </div>
    </section>
  )
}

function Building() {
  const [floors, setFloors] = useState(2)
  return (
    <div className="building">
      <div className="tower" aria-hidden="true">
        {FLOORS.slice(0, floors).map((art, i) => (
          <div key={i} className="floor" style={{ '--n': i } as React.CSSProperties}>
            <img src="/work/shtat/floor-d.webp" alt="" width={1520} height={640} />
            <img
              className="floor-lit"
              src={`/work/shtat/floor-${art}.webp`}
              alt=""
              width={1520}
              height={640}
            />
          </div>
        ))}
      </div>
      <div className="building-side">
        <p className="display" aria-live="polite">
          {floors * 9} {page.desks}
        </p>
        <p className="buttons">
          <button
            type="button"
            className="button is-main"
            disabled={floors === FLOORS.length}
            onClick={() => setFloors(floors + 1)}
          >
            {page.add}
          </button>
          <button
            type="button"
            className="button"
            disabled={floors === 1}
            onClick={() => setFloors(floors - 1)}
          >
            {page.remove}
          </button>
        </p>
      </div>
    </div>
  )
}

export default function ShtatPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project} note={common.demo}>
        <div className="floor floor-cover">
          <img src="/work/shtat/floor-d.webp" alt="" width={1520} height={640} />
          <img
            className="floor-lit"
            src="/work/shtat/floor-a.webp"
            alt=""
            width={1520}
            height={640}
          />
        </div>
      </Cover>
      <Rooms />
      <Spread id="floors" bg="#ffb75c" fg="#17100b" title={page.floors} text={page.floorsText}>
        <Building />
      </Spread>
      <Spread id="walls" bg="#f6ead9" fg="#17100b" title={page.walls} text={page.wallsText}>
        <svg className="walls" viewBox="0 0 1200 220" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${i * 200} 0)`}
              style={{ '--i': i } as React.CSSProperties}
            >
              <path
                d="M6 214V60A94 54 0 0 1 194 60V214Z"
                fill={['#14271e', '#2d1630', '#8a4a16', '#141d4c', '#3a1812', '#1583a5'][i]}
              />
              <circle cx="100" cy="142" r="17" fill="#f6ead9" />
              <path d="M91 146H109L114 188H86Z" fill="#f6ead9" />
            </g>
          ))}
        </svg>
      </Spread>
      <Ending project={project} />
    </>
  )
}
