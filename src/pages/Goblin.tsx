import { useEffect, useRef, useState } from 'react'
import { HATS, ROOM, SKINS, drawGoblin, restPose, seasonHat } from '../lib/goblin'
import type { Hat, Mood, Pose } from '../lib/goblin'
import { prefersReducedMotion } from '../lib/env'
import { goblinPage as page } from '../data/pages'
import type { Trick } from '../data/pages'
import type { Entry } from '../data/projects'
import { Cover, Ending, Spread } from './parts'

type Act = Trick['move'] | 'stand'

/** One goblin holding a pose. `act` decides how he moves, the pointer decides where he looks. */
function Model({
  size,
  skin = 0,
  hat,
  mood,
  act = 'stand',
}: {
  size: number
  skin?: number
  hat: Hat
  mood: Mood
  act?: Act
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const props = useRef({ skin, hat, mood, act })
  props.current = { skin, hat, mood, act }
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    const el = ref.current
    const c = el?.getContext('2d')
    if (!el || !c) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const k = (size / 200) * dpr
    el.width = ROOM.w * k
    el.height = ROOM.h * k
    const pose: Pose = restPose()
    const still = prefersReducedMotion()
    let raf = 0
    let t = 0
    let last = 0
    let blink = Math.random() * 4
    let spin = 0
    let seen = false
    const look = { x: 0, y: 0 }

    const draw = (dt: number) => {
      const now = props.current
      t += dt
      blink -= dt
      if (blink < -0.13) blink = 1.6 + Math.random() * 3.4
      Object.assign(pose, {
        mood: now.mood,
        stride: 0,
        lift: 0,
        tilt: 0,
        armL: 22,
        armR: 22,
        facing: 1,
      })
      pose.blink = blink < 0 ? 1 : 0
      pose.mouth = 0
      pose.squash = Math.sin(t * 2.6) * 0.012
      pose.lookX += (look.x - pose.lookX) * 0.15
      pose.lookY += (look.y - pose.lookY) * 0.15
      let turn = 0
      const beat = Math.sin(t * 9)
      switch (now.act) {
        case 'ceiling':
          turn = Math.PI
          pose.armL = pose.armR = 100 + Math.sin(t * 2) * 12
          break
        case 'perch':
          pose.tilt = Math.sin(t * 1.6) * 7
          pose.armL = pose.armR = 96
          break
        case 'run':
          pose.phase += dt * 24
          pose.stride = 24
          pose.lift = Math.abs(Math.sin(pose.phase)) * 9
          pose.tilt = 9
          pose.armL = 40 + Math.sin(pose.phase) * 60
          pose.armR = 40 - Math.sin(pose.phase) * 60
          break
        case 'dance':
          pose.lift = Math.abs(beat) * 12
          pose.tilt = Math.sin(t * 4.5) * 12
          pose.armL = 120 + beat * 40
          pose.armR = 120 - beat * 40
          break
        case 'meme':
          pose.lift = Math.abs(Math.sin(t * 17)) * 7
          pose.armR = 100
          break
        case 'mouse':
          pose.phase = Math.PI / 2
          pose.stride = 14 + Math.max(0, Math.sin(t * 6)) * 16
          pose.tilt = -8
          break
        case 'sleep':
          pose.tilt = 6 + Math.sin(t * 1.2) * 3
          pose.squash = Math.sin(t * 1.2) * 0.03
          break
        case 'report':
          pose.armR = 128
          pose.mouth = 0.2 + 0.5 * Math.abs(Math.sin(t * 14))
          break
      }
      spin += (turn - spin) * (still ? 1 : Math.min(1, dt * 9))
      drawGoblin(c, pose, SKINS[now.skin], now.hat, k, spin)
    }
    const frame = (now: number) => {
      draw(Math.min(0.04, (now - last) / 1000 || 0.016))
      last = now
      raf = seen ? requestAnimationFrame(frame) : 0
    }
    wake.current = () => {
      if (still) draw(0.3)
    }
    draw(0.016)
    const move = (event: PointerEvent) => {
      const r = el.getBoundingClientRect()
      look.x = Math.max(-1, Math.min(1, (event.clientX - r.left - r.width / 2) / 300))
      look.y = Math.max(-1, Math.min(1, (event.clientY - r.top - r.height * 0.45) / 300))
    }
    if (still) return
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen && !raf) raf = requestAnimationFrame(frame)
    })
    watch.observe(el)
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
      window.removeEventListener('pointermove', move)
    }
  }, [size])
  useEffect(() => wake.current(), [skin, hat, mood, act])
  return <canvas ref={ref} className="model" aria-hidden="true" />
}

const MOODS: Mood[] = ['angry', 'smug', 'happy', 'shock', 'laugh', 'sleepy']

function Wardrobe() {
  const [on, setOn] = useState<string | null>(null)
  return (
    <ul className="wardrobe">
      {SKINS.flatMap((skin, s) =>
        HATS.slice(1).map((hat, h) => {
          const id = `${skin.name}, ${hat}`
          return (
            <li key={id}>
              <button
                type="button"
                aria-label={id}
                onPointerEnter={() => setOn(id)}
                onPointerLeave={() => setOn(null)}
                onFocus={() => setOn(id)}
                onBlur={() => setOn(null)}
              >
                <Model
                  size={130}
                  skin={s}
                  hat={hat}
                  mood={on === id ? 'laugh' : MOODS[(s * 2 + h) % MOODS.length]}
                  act={on === id ? 'dance' : 'stand'}
                />
              </button>
            </li>
          )
        }),
      )}
    </ul>
  )
}

function Tricks() {
  const [at, setAt] = useState(0)
  const trick = page.list[at]
  return (
    <div className="tricks">
      <div className="tricks-stage" data-move={trick.move}>
        <Model size={300} hat={seasonHat()} mood={trick.mood} act={trick.move} />
      </div>
      <ul>
        {page.list.map((item, i) => (
          <li key={item.name}>
            <button
              type="button"
              aria-pressed={i === at}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setAt(i)}
              onClick={() => setAt(i)}
            >
              <b>{item.name}</b>
              <span>{item.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function GoblinPage({ project }: { project: Entry }) {
  return (
    <>
      <Cover project={project} summary={page.summary} note={page.real}>
        <Model size={560} hat={seasonHat()} mood="smug" />
      </Cover>
      <Spread id="tricks" bg="#1e1b18" fg="#fbdf8e" title={page.tricks}>
        <Tricks />
      </Spread>
      <Spread
        id="wardrobe"
        bg="#fbdf8e"
        fg="#1e1b18"
        title={page.wardrobe}
        text={page.wardrobeText}
      >
        <Wardrobe />
      </Spread>
      <Spread id="keys" bg="#c2512f" fg="#fffaf0" title={page.private} text={page.privateText}>
        <ul className="combos">
          {page.keys.map((combo) => (
            <li key={combo.does}>
              {combo.keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
              <span>{combo.does}</span>
            </li>
          ))}
        </ul>
      </Spread>
      <Ending project={project} />
    </>
  )
}
