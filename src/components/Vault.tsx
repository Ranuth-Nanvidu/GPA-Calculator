import type { CSSProperties, KeyboardEvent } from 'react'
import { countedModules, gpa, STAGE_CREDITS, type Electives, type Grades, type Points } from '../lib/gpa'
import { modules, stages, type Module } from '../lib/modules'

interface Props {
  grades: Grades
  electives: Electives
  points: Points
  onOpen: (module: Module) => void
  onPoint: (module: Module | null) => void
}

// The drawing is a hall in one-point perspective. Everything is measured from
// the vanishing point at 0,0, which is also the centre of every arch.
const OPENING = 142
const ARCH_WIDTH = 52
const ARCH_GAP = 12
const FLOOR_FAR = 50
const FLOOR_NEAR = 138
const FLOOR_END = 184
const FLOOR_HALF_WIDTH = 392
const TILES_ACROSS = 8
const FRONT_TILES = 40

const round = (value: number) => Number(value.toFixed(1))

interface Stone {
  /** Null for an elective that hasn't been chosen yet. */
  module: Module | null
  from: number
  to: number
}

/** Places a year's modules around an arch, from left to right. Angles are in radians from the right. */
function stonesFor(stage: number, counted: Module[]): Stone[] {
  let placed = 0
  const place = (module: Module | null, credits: number): Stone => {
    const from = Math.PI * (1 - placed / STAGE_CREDITS)
    placed += credits
    return { module, from, to: Math.PI * (1 - placed / STAGE_CREDITS) }
  }
  const stones = counted.filter((m) => m.stage === stage).map((m) => place(m, m.credits))
  if (placed < STAGE_CREDITS) stones.push(place(null, STAGE_CREDITS - placed))
  return stones
}

function stonePath(inner: number, outer: number, { from, to }: Stone, inset: number) {
  const corner = (radius: number, angle: number) =>
    `${round(radius * Math.cos(angle))} ${round(-radius * Math.sin(angle))}`
  const start = (radius: number) => corner(radius, from - inset / radius)
  const end = (radius: number) => corner(radius, to + inset / radius)
  return `M${start(outer)}A${outer} ${outer} 0 0 1 ${end(outer)}L${end(inner)}A${inner} ${inner} 0 0 0 ${start(inner)}Z`
}

/** An arch outline standing on two legs. */
const archPath = (radius: number, legs: number) =>
  `M${-radius} ${round(legs)}V0A${radius} ${radius} 0 0 1 ${radius} 0V${round(legs)}`

/** The dark tiles of a chequered floor that recedes to the vanishing point. */
function floorPath() {
  const tileWidth = (FLOOR_HALF_WIDTH * 2) / TILES_ACROSS
  const rowDepth = (row: number) => (FLOOR_NEAR * 4) / (4 + row)
  let path = ''
  for (let row = -1; row < 7; row++) {
    const near = rowDepth(row)
    const far = rowDepth(row + 1)
    const half = (row < 0 ? FRONT_TILES : TILES_ACROSS) / 2
    for (let column = -half; column < half; column++) {
      if ((row + column) % 2 === 0) continue
      const x = (edge: number, y: number) => round((edge * tileWidth * y) / FLOOR_NEAR)
      path += `M${x(column, far)} ${round(far)}H${x(column + 1, far)}L${x(column + 1, near)} ${round(near)}H${x(column, near)}Z`
    }
  }
  return path
}

/** A painted sky of stars, kept clear of the arches and the floor. */
function starsPath() {
  const spacing = 36
  const clearance = 412
  let path = ''
  for (let row = -11; row <= 3; row++) {
    for (let column = -55; column <= 55; column++) {
      const x = column * spacing
      const y = row * spacing
      const behindArch = y < 0 ? Math.hypot(x, y) < clearance : Math.abs(x) < clearance
      if ((row + column) % 2 !== 0 || behindArch) continue
      path += `M${x} ${y - 8}l1.6 6.4 6.4 1.6-6.4 1.6-1.6 6.4-1.6-6.4-6.4-1.6 6.4-1.6z`
    }
  }
  return path
}

const FLOOR_OUTLINE = `M${-OPENING} ${FLOOR_FAR}H${OPENING}L${FLOOR_HALF_WIDTH} ${FLOOR_NEAR}H2640V${FLOOR_END}H-2640V${FLOOR_NEAR}H${-FLOOR_HALF_WIDTH}Z`
const FLOOR = floorPath()
const STARS = starsPath()
const CYPRESSES = [
  [-124, 30],
  [-115, 22],
  [-98, 17],
  [70, 18],
  [106, 26],
  [116, 34],
  [127, 24],
]

export const describe = (module: Module, grades: Grades) =>
  `${module.code} ${module.title}, ${module.credits} credits, ${
    grades[module.code] ? `grade ${grades[module.code]}` : 'not graded'
  }`

/** The view through the hall: Florence, with its cathedral dome, among hills. */
function Landscape() {
  return (
    <g>
      <path fill="url(#sky)" d={`${archPath(OPENING, FLOOR_FAR)}Z`} />
      <path fill="#a9bfd0" d="M-142 50V22C-112 8-92 14-66 23S-18 32 8 20 70 8 98 16 130 24 142 18V50Z" />
      <g fill="#8098b3" transform="translate(-12 48) scale(.82)">
        <path d="M-52 0V-17L-44 -22H-8V0ZM-8 0V-22H36V0Z" />
        <path d="M-8 -22C-8 -36 4 -46 12 -49H16C24 -46 36 -36 36 -22Z" />
        <path d="M11 -48V-55L14 -60L17 -55V-48ZM-68 0V-46H-58V0Z" />
        <path d="M36 0V-12H50V-8H62V-13H72V0ZM-68 0V-9H-84V-6H-96V0Z" />
      </g>
      <path fill="#5c7a78" d="M-142 50V39C-104 31-74 44-38 43S34 38 68 41 122 43 142 36V50Z" />
      {CYPRESSES.map(([x, height]) => (
        <path key={x} fill="#33544f" d={`M${x} 50c-5-5-3-${height * 0.7} 0-${height}c3 ${height * 0.3} 5 ${height - 5} 0 ${height}z`} />
      ))}
    </g>
  )
}

export function Vault({ grades, electives, points, onOpen, onPoint }: Props) {
  const counted = countedModules(modules, electives)

  return (
    <svg className="vault" viewBox="-400 -404 800 588" role="group" aria-label="Your degree, one arch for each year">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fb8de" />
          <stop offset=".75" stopColor="#f8ead0" />
        </linearGradient>
        <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".1" />
        </linearGradient>
        <radialGradient id="dusk" gradientUnits="userSpaceOnUse" cx="0" cy="40" r="560">
          <stop offset=".15" stopColor="#0e1850" stopOpacity="0" />
          <stop offset="1" stopColor="#0e1850" stopOpacity=".7" />
        </radialGradient>
      </defs>
      <path className="stars" d={STARS} />
      <path className="vault-wall" d={`${archPath(FLOOR_HALF_WIDTH + 4, FLOOR_NEAR)}Z`} />
      <path className="floor-light" d={FLOOR_OUTLINE} />
      <path className="floor-dark" d={FLOOR} />
      <path fill="url(#dusk)" d={FLOOR_OUTLINE} />
      <Landscape />

      {stages.map((stage, index) => {
        const inner = OPENING + 6 + index * (ARCH_WIDTH + ARCH_GAP)
        const outer = inner + ARCH_WIDTH
        const middle = inner + ARCH_WIDTH / 2
        const pierHeight = round((FLOOR_NEAR / FLOOR_HALF_WIDTH) * outer)
        const average = gpa(
          counted.filter((m) => m.stage === stage),
          grades,
          points,
        )
        return (
          <g className="arch" key={stage} style={{ '--order': index } as CSSProperties}>
            {[-outer, inner].map((x) => (
              <g key={x}>
                <rect className="pier" x={x} y="0" width={ARCH_WIDTH} height={pierHeight} />
                <rect className="capital" x={x - 4} y="0" width={ARCH_WIDTH + 8} height="5" />
                <rect className="capital" x={x - 2} y="7" width={ARCH_WIDTH + 4} height="2" />
                <rect className="capital" x={x - 4} y={pierHeight - 5} width={ARCH_WIDTH + 8} height="5" />
              </g>
            ))}
            <text className="pier-label" x={-middle} y="37">
              <tspan className="pier-word">Year </tspan>
              {stage}
            </text>
            <text className="pier-label pier-gpa" x={middle} y="37">
              {average === null ? '–' : average.toFixed(2)}
            </text>
            {stonesFor(stage, counted).map((stone) => {
              const { module, from, to } = stone
              const grade = module ? grades[module.code] : undefined
              const tilt = 90 - ((from + to) / 2) * (180 / Math.PI)
              const label = (
                <g transform={`rotate(${round(tilt)}) translate(0 ${-middle})`}>
                  {grade && (
                    <text className="stone-grade" y="-9">
                      {grade}
                    </text>
                  )}
                  <text className="stone-code" y={grade ? 13 : 0}>
                    {module?.code ?? 'Elective'}
                  </text>
                </g>
              )
              if (!module) {
                return (
                  <g className="stone stone-open" key="open">
                    <path className="stone-face" d={stonePath(inner, outer, stone, 1.5)} />
                    {label}
                  </g>
                )
              }
              return (
                <g
                  key={module.code}
                  className="stone"
                  data-grade={grade}
                  role="button"
                  tabIndex={0}
                  aria-label={describe(module, grades)}
                  onClick={() => onOpen(module)}
                  onKeyDown={(event: KeyboardEvent) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return
                    event.preventDefault()
                    onOpen(module)
                  }}
                  onMouseEnter={() => onPoint(module)}
                  onMouseLeave={() => onPoint(null)}
                  onFocus={() => onPoint(module)}
                  onBlur={() => onPoint(null)}
                >
                  <path className="stone-face" d={stonePath(inner, outer, stone, 1.5)} />
                  <path fill="url(#sheen)" d={stonePath(inner, outer, stone, 1.5)} />
                  <path className="stone-carving" d={stonePath(inner + 4, outer - 4, stone, 5.5)} />
                  {label}
                </g>
              )
            })}
            <path className="moulding" d={archPath(inner - 3, 0)} />
          </g>
        )
      })}
    </svg>
  )
}

/** One year's arch on its own, as a heading ornament. */
export function YearArch({ stage, counted, grades }: { stage: number; counted: Module[]; grades: Grades }) {
  return (
    <svg className="year-arch" viewBox="-104 -104 208 112" aria-hidden="true">
      {stonesFor(stage, counted).map((stone) => (
        <g
          key={stone.module?.code ?? 'open'}
          className={stone.module ? 'stone' : 'stone stone-open'}
          data-grade={stone.module ? grades[stone.module.code] : undefined}
        >
          <path className="stone-face" d={stonePath(74, 100, stone, 1.5)} />
        </g>
      ))}
      <path className="capital" d="M-103 2H-71V8H-103ZM71 2H103V8H71Z" />
    </svg>
  )
}
