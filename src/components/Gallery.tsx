import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { prefersReducedMotion } from '../lib/env'
import type { Photo } from '../data/site'

const SWIPE_PX = 40
const WIPE_MS = 520

/**
 * Screenshots, one at a time. The next one wipes in over the last from the side it
 * came from, so it is clear which way you went. The previous image stays underneath
 * until the wipe is done.
 */
export default function Gallery({ title, photos }: { title: string; photos: Photo[] }) {
  const [shown, setShown] = useState(0)
  const [under, setUnder] = useState<number | null>(null)
  const [dir, setDir] = useState<'next' | 'prev'>('next')
  const timer = useRef(0)
  const swipe = useRef<number | null>(null)
  const count = photos.length

  const go = (to: number, direction: 'next' | 'prev') => {
    const target = (to + count) % count
    if (target === shown) return
    window.clearTimeout(timer.current)
    if (!prefersReducedMotion()) {
      setUnder(shown)
      timer.current = window.setTimeout(() => setUnder(null), WIPE_MS)
    }
    setDir(direction)
    setShown(target)
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(shown + 1, 'next')
    if (event.key === 'ArrowLeft') go(shown - 1, 'prev')
  }

  const onPointerUp = (event: PointerEvent) => {
    const from = swipe.current
    swipe.current = null
    if (from === null) return
    const moved = event.clientX - from
    if (moved <= -SWIPE_PX) go(shown + 1, 'next')
    else if (moved >= SWIPE_PX) go(shown - 1, 'prev')
  }

  return (
    <figure className="gallery" aria-roledescription="carousel" aria-label={`${title} screenshots`}>
      <div
        className="gallery-frame"
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={(event) => {
          swipe.current = event.clientX
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current = null
        }}
      >
        {under !== null ? (
          <img
            className="gallery-under"
            src={photos[under].src}
            alt=""
            width={1280}
            height={800}
            draggable={false}
          />
        ) : null}
        <img
          key={shown}
          className="gallery-top"
          data-dir={under !== null ? dir : undefined}
          src={photos[shown].src}
          alt={photos[shown].alt}
          width={1280}
          height={800}
          decoding="async"
          draggable={false}
        />
      </div>
      <figcaption className="gallery-bar">
        <span className="gallery-caption" aria-live="polite">
          {photos[shown].caption}
        </span>
        <span className="gallery-count">
          {shown + 1} of {count}
        </span>
        <span className="gallery-buttons">
          <button
            type="button"
            onClick={() => go(shown - 1, 'prev')}
            aria-label="Previous screenshot"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
          <button type="button" onClick={() => go(shown + 1, 'next')} aria-label="Next screenshot">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </span>
      </figcaption>
      <div className="gallery-thumbs">
        {photos.map((photo, i) => (
          <button
            key={photo.src}
            type="button"
            aria-label={photo.caption}
            aria-pressed={i === shown}
            onClick={() => go(i, i > shown ? 'next' : 'prev')}
          >
            <img src={photo.src} alt="" width={1280} height={800} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
    </figure>
  )
}
