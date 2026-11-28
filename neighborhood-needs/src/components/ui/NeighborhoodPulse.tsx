import { useEffect, useState } from 'react'

// A tiny living map: a need pings at one house, a helper walks the streets to it, and it resolves.
// Houses sit on street intersections so every route is a plain "across, then up/down" path.

const COLS = [50, 140, 230, 320]
const ROWS = [50, 130, 210]
const HOMES: Array<[number, number]> = [
  [0, 0], [2, 0], [3, 0], [1, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2],
]

export type PulseStage = 'post' | 'match' | 'connect'

const CYCLE_MS = 4200
const MATCH_AT = 700
const CONNECT_AT = 2700

function pick(seed: number) {
  const target = (seed * 5 + 2) % HOMES.length
  let helper = (seed * 3 + 6) % HOMES.length
  if (helper === target) helper = (helper + 4) % HOMES.length
  return { target, helper }
}

export function NeighborhoodPulse({
  titles,
  onStage,
  className = '',
}: {
  titles: string[]
  onStage?: (s: PulseStage) => void
  className?: string
}) {
  const [cycle, setCycle] = useState(0)
  const [stage, setStage] = useState<PulseStage>('post')

  useEffect(() => {
    setStage('post')
    const a = setTimeout(() => setStage('match'), MATCH_AT)
    const b = setTimeout(() => setStage('connect'), CONNECT_AT)
    const c = setTimeout(() => setCycle((n) => n + 1), CYCLE_MS)
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c) }
  }, [cycle])

  useEffect(() => { onStage?.(stage) }, [stage, onStage])

  const { target, helper } = pick(cycle)
  const [tx, ty] = [COLS[HOMES[target][0]], ROWS[HOMES[target][1]]]
  const [hx, hy] = [COLS[HOMES[helper][0]], ROWS[HOMES[helper][1]]]
  const route = `M${hx} ${hy} H${tx} V${ty}`
  const title = titles.length ? titles[cycle % titles.length] : 'A neighbor needs a hand'
  const bubbleLeft = tx >= 185 // right half: open the label toward the center so it never clips

  return (
    <div className={`nb-pulse relative ${className}`}>
      <svg viewBox="0 0 370 260" className="h-full w-full" role="img" aria-label="Live map: a neighbor posts a need and a nearby helper heads over">
        <g className="nb-streets">
          {ROWS.map((y) => <line key={`r${y}`} x1="10" x2="360" y1={y} y2={y} />)}
          {COLS.map((x) => <line key={`c${x}`} y1="10" y2="250" x1={x} x2={x} />)}
        </g>
        <g className="nb-traffic" aria-hidden="true">
          {ROWS.map((y, i) => <line key={`tr${y}`} x1="10" x2="360" y1={y} y2={y} style={{ animationDelay: `${i * -1.3}s` }} />)}
          {COLS.map((x, i) => <line key={`tc${x}`} y1="10" y2="250" x1={x} x2={x} style={{ animationDelay: `${i * -0.9}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }} />)}
        </g>

        <path key={`route-${cycle}`} d={route} className={`nb-route ${stage !== 'post' ? 'is-on' : ''}`} />

        {HOMES.map(([c, r], i) => {
          const x = COLS[c], y = ROWS[r]
          const state = i === target ? (stage === 'connect' ? 'done' : 'asking') : i === helper && stage !== 'post' ? 'helper-home' : ''
          return (
            <g key={i} className={`nb-home ${state}`} transform={`translate(${x} ${y})`}>
              <rect x="-9" y="-9" width="18" height="18" rx="5" />
            </g>
          )
        })}

        <g key={`ping-${cycle}`} transform={`translate(${tx} ${ty})`} aria-hidden="true">
          {stage !== 'connect' && <><circle r="10" className="nb-ping" /><circle r="10" className="nb-ping nb-ping-2" /></>}
          {stage === 'connect' && (
            <g className="nb-done">
              <circle r="13" />
              <path d="M-5 0.5 -1.5 4 5.5 -3.5" className="check" />
            </g>
          )}
        </g>

        {stage === 'match' && (
          <circle key={`walker-${cycle}`} r="6" className="nb-walker" style={{ offsetPath: `path('${route}')` }} />
        )}
      </svg>

      <div
        key={`bubble-${cycle}`}
        className="nb-bubble pointer-events-none absolute max-w-[62%] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-medium text-[var(--color-text)] shadow-lg backdrop-blur-md"
        style={{
          top: `${(ty / 260) * 100}%`,
          ...(bubbleLeft ? { right: `${100 - (tx / 370) * 100 + 5}%` } : { left: `${(tx / 370) * 100 + 5}%` }),
        }}
      >
        {stage === 'connect' ? 'Helper on the way' : title}
      </div>
    </div>
  )
}
