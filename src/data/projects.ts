import { bandpen, birkun, goblin, hamshira, hours, rosa, shtat, spectator } from './site'
import type { Project } from './site'

/** Every project, in the order the posters hang and the pages lead into one another. */
export type Entry = Project & { id: string; bg: string; fg: string }

export const PROJECTS: Entry[] = [
  { id: 'goblin', bg: '#f2bd3d', fg: '#1e1b18', ...goblin },
  { id: 'rosa', bg: '#cfe5df', fg: '#12302c', ...rosa },
  { id: 'shtat', bg: '#17100b', fg: '#f6ead9', ...shtat },
  { id: 'bandpen', bg: '#fbf4e2', fg: '#11163a', ...bandpen },
  { id: 'hours', bg: '#12262b', fg: '#f0e4cd', ...hours },
  { id: 'birkun', bg: '#f0d7a9', fg: '#2b1a12', ...birkun },
  { id: 'hamshira', bg: '#063f3d', fg: '#e3f4f2', ...hamshira },
  { id: 'spectator', bg: '#0b0f16', fg: '#e8b765', ...spectator },
]

export const projectOf = (path: string) =>
  PROJECTS.find((p) => path.replace(/\/$/, '') === `/work/${p.id}`)
