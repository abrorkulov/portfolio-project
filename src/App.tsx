import { useLayoutEffect, useState } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import Lab from './components/Lab'
import Work from './components/Work'
import { About, Contact, Stack } from './components/Sections'

/**
 * One page, read top to bottom: what he says he does, the proof, who he is, a working
 * crackme, the stack, and how to reach him.
 */
export default function App() {
  const [cracked, setCracked] = useState(false)

  // The browser looks for the anchor while #root is still empty, finds nothing and
  // stays at the top, so a shared link to #contact has to be honoured here.
  useLayoutEffect(() => {
    const target = window.location.hash.slice(1)
    if (!target) return
    // 'instant', not 'auto': auto inherits the stylesheet's smooth scrolling. Then once
    // more, because the fonts arriving move everything.
    const jump = () =>
      document.getElementById(target)?.scrollIntoView({ behavior: 'instant' as ScrollBehavior })
    jump()
    void document.fonts.ready.then(jump)
  }, [])

  return (
    <>
      <a className="skip" href="#work">
        Skip to work
      </a>
      <Header />
      <main>
        <Hero />
        <Work />
        <About />
        <Lab onCracked={() => setCracked(true)} />
        <Stack />
        <Contact cracked={cracked} />
      </main>
    </>
  )
}
