/** How the scroll is spent, in screens. Its own file, so the page knows its height before three.js arrives. */
export const COUNT = 8
export const FIRST = 2.1
export const STEP = 1.1
export const LENGTH = FIRST + STEP * (COUNT - 1) + 1.4

/** The light each landmark stands in, in the order of PROJECTS. */
export const LAMPS = [
  '#ff5a52',
  '#a9f06a',
  '#ffab4a',
  '#46dcc0',
  '#ffb65c',
  '#ffd08a',
  '#3fe0d8',
  '#ffbe3d',
]
