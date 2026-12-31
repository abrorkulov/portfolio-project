import { useEffect } from 'react'
import type { ComponentType } from 'react'
import type { Entry } from '../data/projects'
import BandPen from './BandPen'
import BirKun from './BirKun'
import Goblin from './Goblin'
import Hamshira from './Hamshira'
import Hours from './Hours'
import Rosa from './Rosa'
import Shtat from './Shtat'
import Spectator from './Spectator'
import './pages.css'

const PAGES: Record<string, ComponentType<{ project: Entry }>> = {
  bandpen: BandPen,
  goblin: Goblin,
  shtat: Shtat,
  rosa: Rosa,
  hours: Hours,
  birkun: BirKun,
  hamshira: Hamshira,
  spectator: Spectator,
}

export default function ProjectPage({ project }: { project: Entry }) {
  const Page = PAGES[project.id]
  useEffect(() => {
    window.dispatchEvent(new Event('ground'))
  }, [project])
  return <Page project={project} />
}
