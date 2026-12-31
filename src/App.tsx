import { useEffect, useLayoutEffect, useState } from 'react'
import Goblin from './components/Goblin'
import type { Look, Order } from './components/Goblin'
import Header from './components/Header'
import Hero from './components/Hero'
import Lab from './components/Lab'
import Work from './components/Work'
import { About, Contact, Stack } from './components/Sections'
import { seasonHat } from './lib/goblin'
import { trackVisit, visit } from './lib/visit'
import { goblin } from './data/site'

/**
 * One page, and it goes down: the products on the surface, who made them, the stack layer by
 * layer, a working crackme at the bottom, and then back up to say hello.
 */
export default function App() {
  const [cracked, setCracked] = useState(false)
  const [loose, setLoose] = useState(false)
  const [look, setLook] = useState<Look>(() => ({ skin: 0, hat: seasonHat() }))
  const [remark, setRemark] = useState<Order | null>(null)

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

  useEffect(trackVisit, [])

  // Once he is out, he has something to say about each place, once.
  useEffect(() => {
    if (!loose) {
      setRemark(null)
      return
    }
    const said = new Set<string>()
    return visit.subscribe(() => {
      const last = visit.runs[visit.runs.length - 1]
      if (!last || said.has(last.id) || last.to - last.from < 1.5) return
      said.add(last.id)
      const says = goblin.spots[last.id]
      if (says) setRemark({ id: Date.now(), x: 0.15 + Math.random() * 0.6, says })
    })
  }, [loose])

  return (
    <>
      <a className="skip" href="#work">
        Skip to work
      </a>
      <Header />
      <main data-cracked={cracked ? '' : undefined}>
        <Hero />
        <Work look={look} setLook={setLook} loose={loose} setLoose={setLoose} />
        <About />
        <Stack />
        <Lab onCracked={() => setCracked(true)} />
        <Contact cracked={cracked} />
      </main>
      {loose ? (
        <div className="loose">
          <Goblin look={look} size={window.innerWidth < 760 ? 92 : 130} order={remark} entering />
          <button type="button" className="button loose-back" onClick={() => setLoose(false)}>
            {goblin.back}
          </button>
        </div>
      ) : null}
    </>
  )
}
