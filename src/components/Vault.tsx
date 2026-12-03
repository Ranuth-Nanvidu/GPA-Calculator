import type { KeyboardEvent } from 'react'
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
const OPENING = 144
const ARCH_GAP = 5
const ARCH_WIDTH = 58
const FLOOR_FAR = 50
const FLOOR_NEAR = 138
const FLOOR_END = 184
const FLOOR_HALF_WIDTH = 396
const TILES_ACROSS = 8
const FRONT_TILES = 40

const round = (value: number) => Number(value.toFixed(1))

/** A block of an arch between two angles, in radians from the right-hand side. */
function stonePath(inner: number, outer: number, from: number, to: number, inset: number) {
  const corner = (radius: number, angle: number) =>
    `${round(radius * Math.cos(angle))} ${round(-radius * Math.sin(angle))}`
  const start = (radius: number) => corner(radius, from - inset / radius)
  const end = (radius: number) => corner(radius, to + inset / radius)
  return `M${start(outer)}A${outer} ${outer} 0 0 1 ${end(outer)}L${end(inner)}A${inner} ${inner} 0 0 0 ${start(inner)}Z`
}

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

const FLOOR = floorPath()
const STARS = starsPath()

export const describe = (module: Module, grades: Grades) =>
  `${module.code} ${module.title}, ${module.credits} credits, ${
    grades[module.code] ? `grade ${grades[module.code]}` : 'not graded'
  }`

export function Vault({ grades, electives, points, onOpen, onPoint }: Props) {
  const counted = countedModules(modules, electives)

  return (
    <svg className="vault" viewBox="-400 -404 800 588" role="group" aria-label="Your degree, one arch for each year">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fb8de" />
          <stop offset="1" stopColor="#f6e6c8" />
        </linearGradient>
      </defs>
      <path className="stars" d={STARS} />
      <path className="vault-wall" d={`M-395 ${FLOOR_NEAR}V0A395 395 0 0 1 395 0V${FLOOR_NEAR}Z`} />

      <path
        className="floor-light"
        d={`M${-OPENING} ${FLOOR_FAR}H${OPENING}L${FLOOR_HALF_WIDTH} ${FLOOR_NEAR}H2640V${FLOOR_END}H-2640V${FLOOR_NEAR}H${-FLOOR_HALF_WIDTH}Z`}
      />
      <path className="floor-dark" d={FLOOR} />

      <path fill="url(#sky)" d={`M${-OPENING} ${FLOOR_FAR}V0A${OPENING} ${OPENING} 0 0 1 ${OPENING} 0V${FLOOR_FAR}Z`} />
      <path fill="#8ba9bf" d="M-144 50V24C-112 10-92 16-66 25S-18 34 8 21 70 8 98 18 130 25 144 20V50Z" />
      <path fill="#5f8088" d="M-144 50V38C-104 28-74 42-38 40S34 30 68 37 122 42 144 34V50Z" />

      {stages.map((stage, index) => {
        const inner = OPENING + 4 + index * (ARCH_WIDTH + ARCH_GAP)
        const outer = inner + ARCH_WIDTH
        const middle = inner + ARCH_WIDTH / 2
        const pierHeight = (FLOOR_NEAR / FLOOR_HALF_WIDTH) * outer
        const inStage = counted.filter((m) => m.stage === stage)
        const average = gpa(inStage, grades, points)
        let credits = 0

        const stone = (module: Module | null, size: number) => {
          const from = Math.PI * (1 - credits / STAGE_CREDITS)
          credits += size
          const to = Math.PI * (1 - credits / STAGE_CREDITS)
          const tilt = 90 - ((from + to) / 2) * (180 / Math.PI)
          const grade = module ? grades[module.code] : undefined
          const face = <path className="stone-face" d={stonePath(inner, outer, from, to, 1.5)} />
          const label = (
            <g transform={`rotate(${round(tilt)}) translate(0 ${-middle})`}>
              {grade && (
                <text className="stone-grade" y="-9">
                  {grade}
                </text>
              )}
              <text className="stone-code" y={grade ? 15 : 0}>
                {module?.code ?? 'Elective'}
              </text>
            </g>
          )
          if (!module) {
            return (
              <g className="stone stone-open" key={`elective-${credits}`}>
                {face}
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
              {face}
              <path className="stone-carving" d={stonePath(inner + 5, outer - 5, from, to, 6.5)} />
              {label}
            </g>
          )
        }

        const stones = inStage.map((module) => stone(module, module.credits))
        const missing = STAGE_CREDITS - credits
        return (
          <g key={stage}>
            {[-outer, inner].map((x) => (
              <rect className="pier" key={x} x={x} y="2" width={ARCH_WIDTH} height={round(pierHeight - 2)} />
            ))}
            <text className="pier-label" x={-middle} y="34">
              <tspan className="pier-word">Year </tspan>
              {stage}
            </text>
            <text className="pier-label pier-gpa" x={middle} y="34">
              {average === null ? '–' : average.toFixed(2)}
            </text>
            {stones}
            {missing > 0 && stone(null, missing)}
          </g>
        )
      })}
    </svg>
  )
}
