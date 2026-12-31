import type { CSSProperties } from 'react'
import { layersOf } from '../lib/discs'
import type { DiscKind } from '../lib/discs'

/** One of BirKun's drawings, cut into layers that move by themselves. */
export function Disc({ kind, bare = false }: { kind: DiscKind; bare?: boolean }) {
  const art = layersOf(kind).map((layer, i) => (
    <g
      key={i}
      className={layer.m ? `move-${layer.m}` : undefined}
      style={
        { transformOrigin: `${layer.at[0]}px ${layer.at[1]}px`, '--g': layer.g } as CSSProperties
      }
    >
      {layer.shapes.map((s, j) => (
        <path
          key={j}
          d={s.d}
          fill={s.fill ?? 'none'}
          stroke={s.stroke}
          strokeWidth={s.w}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={s.o}
        />
      ))}
    </g>
  ))
  if (bare) return <>{art}</>
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <clipPath id={`disc-${kind}`}>
        <circle cx="100" cy="100" r="100" />
      </clipPath>
      <g clipPath={`url(#disc-${kind})`}>{art}</g>
    </svg>
  )
}
