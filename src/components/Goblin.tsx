import { useEffect, useRef, useState } from 'react'
import { ROOM, SKINS, drawGoblin, restPose } from '../lib/goblin'
import type { Hat, Mood } from '../lib/goblin'
import { prefersReducedMotion } from '../lib/env'
import { goblin } from '../data/site'

export type Look = { skin: number; hat: Hat }
export type Order = { id: number; x: number; says: string }

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const GRAVITY = 2600

/**
 * One goblin on the floor of whatever box holds him: his own desktop in the Work section,
 * or the whole window once he has been let out. He walks, talks, follows the pointer with
 * his eyes, and can be grabbed and thrown.
 *
 * Everything that moves lives in one animation loop and is written straight to the canvas;
 * React only hears about new lines to say.
 */
export default function Goblin({
  look,
  size,
  order,
  entering = false,
}: {
  look: Look
  /** Width of the body in CSS pixels. */
  size: number
  /** Something to walk up to and comment on. */
  order?: Order | null
  /** Walk in from the edge rather than already standing there. */
  entering?: boolean
}) {
  const room = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const [words, setWords] = useState('')
  const lookRef = useRef(look)
  lookRef.current = look
  const command = useRef<((order: Order) => void) | null>(null)

  useEffect(() => {
    const host = room.current
    const el = canvas.current
    const talk = bubble.current
    const c = el?.getContext('2d')
    if (!host || !el || !c || !talk) return

    const k = size / 200
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = ROOM.w * k * dpr
    el.height = ROOM.h * k * dpr
    el.style.width = `${ROOM.w * k}px`
    el.style.height = `${ROOM.h * k}px`

    const still = prefersReducedMotion()
    const pose = restPose()
    let W = host.clientWidth
    let H = host.clientHeight
    let x = entering ? -size : W * 0.62
    let y = 0 // height of the feet above the floor
    let spin = 0
    let vx = 0
    let vy = 0
    let state: 'idle' | 'walk' | 'held' | 'air' = 'idle'
    let target = x
    let fast = false
    let then: (() => void) | null = null
    let wait = 2.5
    let breath = 0
    let blink = 2
    let laugh = 0
    let speech: { text: string; at: number; until: number } | null = null
    let moodUntil = 0
    let clock = 0
    const eye = { x: 0, y: 0, known: false }
    const hand = { dx: 0, dy: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, moved: 0 }

    const mood = (m: Mood, seconds: number) => {
      pose.mood = m
      moodUntil = clock + seconds
    }
    const say = (text: string) => {
      speech = { text, at: clock, until: clock + text.length / 26 + 1.6 + text.length * 0.04 }
      setWords(text)
    }
    const walkTo = (to: number, run: boolean, done: (() => void) | null = null) => {
      const edge = size * 0.55
      target = Math.max(edge, Math.min(W - edge, to))
      fast = run
      then = done
      state = 'walk'
    }
    command.current = (o) => {
      if (state === 'held' || state === 'air') return
      if (still) {
        say(o.says)
        return
      }
      speech = null
      setWords('')
      walkTo(o.x * W, true, () => {
        mood('smug', 4)
        say(o.says)
      })
    }

    const next = () => {
      const dice = Math.random()
      if (dice < 0.5) walkTo(Math.random() * W, Math.random() < 0.25)
      else if (dice < 0.82) {
        mood(Math.random() < 0.5 ? 'smug' : 'angry', 5)
        say(pick(goblin.idle))
      } else laugh = 1
      wait = 3 + Math.random() * 4
    }

    const place = () => {
      const left = x - (ROOM.x + 100) * k
      const top = H - y - (ROOM.h - ROOM.bottom) * k
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`
      if (speech) {
        const w = talk.offsetWidth
        const bx = Math.max(8, Math.min(W - w - 8, x - w / 2))
        const by = Math.max(8, top + ROOM.top * k - 14 - talk.offsetHeight - pose.lift * k)
        talk.style.transform = `translate3d(${bx}px, ${by}px, 0)`
        talk.style.setProperty('--tail', `${Math.max(16, Math.min(w - 16, x - bx))}px`)
      }
      const chars = speech ? Math.ceil((clock - speech.at) * 26) : 0
      talk.dataset.on = speech ? '' : 'off'
      const typed = talk.firstElementChild as HTMLElement | null
      if (typed && speech) typed.textContent = still ? speech.text : speech.text.slice(0, chars)
      drawGoblin(c, pose, SKINS[lookRef.current.skin], lookRef.current.hat, k * dpr, spin)
    }

    const step = (dt: number) => {
      clock += dt
      breath += dt
      blink -= dt
      pose.blink = blink < 0 ? 1 : 0
      if (blink < -0.13) blink = 1.6 + Math.random() * 3.4

      if (eye.known) {
        const rect = host.getBoundingClientRect()
        const ex = rect.left + x
        const ey = rect.top + H - y - 140 * k
        const tx = Math.max(-1, Math.min(1, (eye.x - ex) / (260 * k)))
        const ty = Math.max(-1, Math.min(1, (eye.y - ey) / (260 * k)))
        pose.lookX += (tx - pose.lookX) * 0.18
        pose.lookY += (ty - pose.lookY) * 0.18
      }

      if (state !== 'walk' && state !== 'held')
        pose.squash = pose.squash * Math.exp(-dt * 9) + Math.sin(breath * 2.6) * 0.0016

      if (state === 'walk') {
        const speed = (fast ? 520 : 150) * k * 1.4
        pose.facing = target >= x ? 1 : -1
        pose.stride = fast ? 24 : 14
        x += Math.max(-speed * dt, Math.min(speed * dt, target - x))
        pose.phase += dt * (fast ? 24 : 12)
        pose.lift = Math.abs(Math.sin(pose.phase)) * (fast ? 9 : 4)
        pose.tilt = fast ? 9 : 2 + Math.sin(pose.phase) * 3
        pose.armL = 40 + Math.sin(pose.phase) * (fast ? 60 : 24)
        pose.armR = 40 - Math.sin(pose.phase) * (fast ? 60 : 24)
        if (Math.abs(target - x) < 1) {
          state = 'idle'
          pose.stride = pose.lift = pose.tilt = 0
          pose.armL = pose.armR = 22
          pose.squash = 0.1
          const done = then
          then = null
          done?.()
        }
      } else if (state === 'held') {
        pose.mood = 'shock'
        pose.stride = 12
        pose.phase += dt * 18
        pose.armL = 128 + Math.sin(clock * 22) * 18
        pose.armR = 128 - Math.sin(clock * 22) * 18
        x += (hand.x + hand.dx - x) * 0.45
        y += (hand.y + hand.dy - y) * 0.45
        spin += (Math.max(-0.7, Math.min(0.7, hand.vx * 0.0006)) - spin) * 0.15
        hand.vx *= 0.92
        hand.vy *= 0.92
      } else if (state === 'air') {
        vy -= GRAVITY * dt
        x += vx * dt
        y += vy * dt
        spin += vx * dt * 0.006
        const edge = size * 0.4
        if (x < edge || x > W - edge) {
          x = Math.max(edge, Math.min(W - edge, x))
          vx *= -0.6
        }
        if (y > H - size * 0.4 && vy > 0) vy = 0
        if (y <= 0) {
          y = 0
          pose.squash = Math.min(0.32, Math.abs(vy) / 5200 + 0.06)
          if (vy < -420) {
            vy *= -0.42
            vx *= 0.7
          } else {
            state = 'idle'
            spin = 0
            pose.stride = 0
            pose.armL = pose.armR = 22
            mood('angry', 4)
            say(pick(goblin.thrown))
            wait = 5
          }
        }
      } else {
        spin *= Math.exp(-dt * 10)
        if (laugh > 0) {
          laugh -= dt
          pose.mood = 'laugh'
          pose.lift = Math.abs(Math.sin(clock * 17)) * 7
          if (laugh <= 0) {
            pose.lift = 0
            pose.mood = 'smug'
          }
        } else if (!speech) {
          if (clock > moodUntil) pose.mood = 'angry'
          wait -= dt
          if (wait <= 0) next()
        }
      }

      if (speech) {
        const typing = clock - speech.at < speech.text.length / 26
        pose.mouth = typing ? 0.2 + 0.6 * Math.abs(Math.sin(clock * 19)) : 0
        if (clock > speech.until) {
          speech = null
          setWords('')
        }
      } else pose.mouth = 0
    }

    let raf = 0
    let last = 0
    let seen = true
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016)
      last = now
      step(dt)
      place()
      raf = seen ? requestAnimationFrame(frame) : 0
    }
    if (still) {
      pose.mood = 'smug'
      place()
      // The loop is off, so a line he has been asked for is drawn when it arrives.
      const id = window.setInterval(() => {
        if (!speech) return
        clock += 0.25
        if (clock > speech.until) {
          speech = null
          setWords('')
        }
        place()
      }, 250)
      const off = command.current
      return () => {
        window.clearInterval(id)
        if (command.current === off) command.current = null
      }
    }
    raf = requestAnimationFrame(frame)
    if (entering) walkTo(W * 0.24, true)

    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      if (seen && !raf) raf = requestAnimationFrame(frame)
    })
    watch.observe(host)
    const resize = new ResizeObserver(() => {
      W = host.clientWidth
      H = host.clientHeight
      x = Math.min(x, W - size * 0.5)
    })
    resize.observe(host)

    const local = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: rect.bottom - event.clientY }
    }
    const onMove = (event: PointerEvent) => {
      eye.x = event.clientX
      eye.y = event.clientY
      eye.known = true
      if (state !== 'held') return
      const p = local(event)
      const dt = Math.max(8, event.timeStamp - hand.t) / 1000
      hand.vx = hand.vx * 0.5 + ((p.x - hand.x) / dt) * 0.5
      hand.vy = hand.vy * 0.5 + ((p.y - hand.y) / dt) * 0.5
      hand.moved += Math.abs(p.x - hand.x) + Math.abs(p.y - hand.y)
      hand.x = p.x
      hand.y = p.y
      hand.t = event.timeStamp
      if (hand.moved > 12 && speech?.text !== goblin.held) say(goblin.held)
    }
    const onDown = (event: PointerEvent) => {
      event.preventDefault()
      el.setPointerCapture(event.pointerId)
      const p = local(event)
      Object.assign(hand, {
        ...p,
        dx: x - p.x,
        dy: y - p.y,
        vx: 0,
        vy: 0,
        moved: 0,
        t: event.timeStamp,
      })
      state = 'held'
      then = null
      laugh = 0
    }
    const onUp = () => {
      if (state !== 'held') return
      if (hand.moved < 8) {
        // A poke, not a throw.
        state = 'idle'
        pose.stride = 0
        pose.armL = pose.armR = 22
        pose.squash = 0.16
        y = 0
        mood(Math.random() < 0.5 ? 'angry' : 'smug', 3)
        if (Math.random() < 0.25) laugh = 0.9
        say(pick(goblin.poked))
        wait = 4
        return
      }
      state = 'air'
      vx = Math.max(-1500, Math.min(1500, hand.vx))
      vy = Math.max(-1200, Math.min(1500, hand.vy))
      speech = null
      setWords('')
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
      resize.disconnect()
      command.current = null
      window.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [size, entering])

  useEffect(() => {
    if (order) command.current?.(order)
  }, [order])

  return (
    <div ref={room} className="goblin-room">
      <p ref={bubble} className="goblin-says" data-on="off" aria-hidden="true">
        <span />
      </p>
      <canvas ref={canvas} className="goblin" role="img" aria-label="The desktop goblin" />
      <span className="sr-only" aria-live="polite">
        {order && words === order.says ? words : ''}
      </span>
    </div>
  )
}
