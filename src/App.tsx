import { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react'
import Goblin from './components/Goblin'
import type { Look, Order } from './components/Goblin'
import Header from './components/Header'
import Posters from './components/Posters'
import Lab from './components/Lab'
import Blocks from './components/Blocks'
import Work from './components/Work'
import { About, Contact, Stack } from './components/Sections'
import { projectOf } from './data/projects'
import City from './city/City'
import { goblin, meta, work } from './data/site'
import { seasonHat } from './lib/goblin'
import { setPreload, usePath } from './lib/router'
import { trackVisit, visit } from './lib/visit'

const load = () => import('./pages')
const ProjectPage = lazy(load)
// The screen stays covered until the page under it is ready.
setPreload((path) => (projectOf(path) ? load() : Promise.resolve()))

type HomeProps = {
  look: Look
  setLook: (look: Look) => void
  loose: boolean
  setLoose: (loose: boolean) => void
}

/** The page that goes down: products, person, stack, crackme, and back up to say hello. */
function Home(pet: HomeProps) {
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
    <main data-cracked={cracked ? '' : undefined}>
      <City />
      <Work {...pet} />
      <About />
      <Stack />
      <Lab onCracked={() => setCracked(true)} />
      <Contact cracked={cracked} />
    </main>
  )
}

export default function App() {
  const path = usePath()
  const project = projectOf(path)
  const wall = path.replace(/\/$/, '') === '/work'
  const [loose, setLoose] = useState(false)
  const [look, setLook] = useState<Look>(() => ({ skin: 0, hat: seasonHat() }))
  const [remark, setRemark] = useState<Order | null>(null)

  useEffect(trackVisit, [])
  useEffect(() => {
    window.dispatchEvent(new Event('ground'))
    document.title = project
      ? `${project.title}: ${project.kind} — ${meta.name}`
      : wall
        ? `${work.title} — ${meta.name}`
        : `${meta.name} — ${meta.role}`
  }, [project, wall])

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
      <a className="skip" href={project || wall ? '/work' : '#try'}>
        Skip to work
      </a>
      <Header home={!project && !wall} />
      {project ? (
        <main key={project.id}>
          <Suspense fallback={<div className="waiting" style={{ background: project.bg }} />}>
            <ProjectPage project={project} />
          </Suspense>
        </main>
      ) : wall ? (
        <main key="wall">
          <Posters />
          <Contact cracked={false} />
        </main>
      ) : (
        <Home look={look} setLook={setLook} loose={loose} setLoose={setLoose} />
      )}
      {loose ? (
        <div className="loose">
          <Goblin look={look} size={window.innerWidth < 760 ? 92 : 130} order={remark} entering />
          <button type="button" className="button loose-back" onClick={() => setLoose(false)}>
            {goblin.back}
          </button>
        </div>
      ) : null}
      <Blocks />
    </>
  )
}
