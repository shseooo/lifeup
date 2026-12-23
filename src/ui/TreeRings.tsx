import type { RingState } from '../core/rules'

const STEP = 2.25

/** A slightly uneven closed curve, so the rings read as wood and not as a target. */
function ringPath(i: number): string {
  const r = 5 + i * STEP
  const wobble = 0.012 * r
  const pts = Array.from({ length: 48 }, (_, k) => {
    const a = (k / 48) * Math.PI * 2
    const d = r + wobble * (Math.sin(a * 2 + 0.6) + 0.6 * Math.sin(a * 3 + 2) + 0.3 * Math.sin(a * 7 + i * 0.15))
    return `${(160 + d * Math.cos(a)).toFixed(1)} ${(160 + d * Math.sin(a)).toFixed(1)}`
  })
  return `M${pts.join('L')}Z`
}
const PATHS = Array.from({ length: 66 }, (_, i) => ringPath(i))

export function TreeRings({ rings, label }: { rings: RingState[]; label: string }) {
  return (
    <svg className="rings" viewBox="0 0 320 320" role="img" aria-label={label}>
      {rings.map((ring, i) => {
        const kind =
          ring.state === 'future' ? 'future'
          : ring.state === 'today' ? 'today'
          : ring.ratio === null ? 'rest'
          : ring.ratio === 0 ? 'missed'
          : 'grown'
        const width = kind === 'grown' || kind === 'today' ? 0.7 + 1.5 * (ring.ratio ?? 0) : 0.6
        return <path key={ring.day} d={PATHS[i]} className={`ring ring-${kind}`} strokeWidth={width} />
      })}
    </svg>
  )
}
