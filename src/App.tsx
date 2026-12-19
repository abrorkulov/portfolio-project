import { useEffect, useLayoutEffect, useState } from 'react'
import Hero from './components/Hero'
import Lab from './components/Lab'
import Work, { Marquee } from './components/Work'
import { Cursor, Nav } from './components/Chrome'
import { useAnchorFlights } from './lib/hooks'
import { About, Contact, Stack } from './components/Sections'
import { startReveals, startSmoothScroll } from './lib/motion'

/**
 * One page, read top to bottom: the name, the work, who he is, a working crackme,
 * the stack, and how to reach him.
 */
export default function App() {
  const [cracked, setCracked] = useState(false)
  useAnchorFlights()

  // The browser looks for the anchor while #root is still empty, finds nothing and
  // stays at the top, so a shared link to #contact has to be honoured here. 'instant',
  // then once more after the fonts arrive and move everything.
  useLayoutEffect(() => {
    const target = window.location.hash.slice(1)
    if (!target) return
    const jump = () =>
      document.getElementById(target)?.scrollIntoView({ behavior: 'instant' as ScrollBehavior })
    jump()
    void document.fonts.ready.then(jump)
  }, [])

  useEffect(() => {
    const stopScroll = startSmoothScroll()
    const stopReveals = startReveals()
    return () => {
      stopScroll()
      stopReveals()
    }
  }, [])

  return (
    <>
      <a className="skip" href="#work">
        Skip to work
      </a>
      <Cursor />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Work />
        <About />
        <Lab onCracked={() => setCracked(true)} />
        <Stack />
        <Contact cracked={cracked} />
      </main>
    </>
  )
}
