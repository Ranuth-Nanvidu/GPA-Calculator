import type { CSSProperties } from 'react'
import { columnsFor, describe, letterAt, scaleFor, SHORT, ticksFor } from '../lib/chart'
import { creditsEarned, gpa, isPass, STAGE_CREDITS, type Grades, type Points } from '../lib/gpa'
import { stages, type Module } from '../lib/modules'

interface Props {
  counted: Module[]
  grades: Grades
  points: Points
  gpa: number | null
  /** The saved GPA, while other grades are being tried out. */
  savedGpa: number | null
  /** The average needed in the modules that aren't graded, if there's a target. */
  needed: number | null
  /** The years to draw. All of them, unless it's a smaller drawing. */
  years?: number[]
  onOpen: (module: Module) => void
  onPoint: (module: Module | null) => void
  onYear: (stage: number) => void
}

/** How much of a name fits in a column. */
const widthOf = (credits: number) => (credits < 30 ? 'narrow' : credits < 60 ? 'medium' : 'wide')

const style = (values: Record<`--${string}`, number>) => values as CSSProperties

/**
 * The degree on squared paper. A square is 15 credits wide, and a module is coloured in up to its grade points.
 * The GPA is therefore the level of the coloured squares.
 */
export function GradeChart({
  counted,
  grades,
  points,
  gpa: overall,
  savedGpa,
  needed,
  years = stages,
  onOpen,
  onPoint,
  onYear,
}: Props) {
  const { top, rows } = scaleFor(points)
  const percent = (value: number) => (value / top) * 100
  const ticks = ticksFor(points)

  return (
    <div className="chart" role="group" aria-label="Your degree on squared paper" style={style({ '--rows': rows })}>
      {years.map((stage, index) => {
        const inStage = counted.filter((m) => m.stage === stage)
        const average = gpa(inStage, grades, points)
        return (
          <div className="chart-year" key={stage}>
            <div className="plot">
              {ticks.map((grade) => (
                <span className="tick" key={grade} aria-hidden="true" style={style({ '--at': percent(points[grade]) })}>
                  <b>{grade}</b>
                </span>
              ))}
              {columnsFor(stage, counted).map(({ module, credits }) => {
                const grade = module ? grades[module.code] : undefined
                const block = grade && percent(points[grade])
                const size = style({
                  '--credits': credits,
                  '--at': block ?? (needed === null ? 0 : percent(needed)),
                })
                const inside = (
                  <>
                    <span className="fill" />
                    <b
                      className="column-grade"
                      style={block === undefined ? undefined : style({ '--at': letterAt(block, overall && percent(overall)) })}
                    >
                      {grade}
                    </b>
                  </>
                )
                if (!module) {
                  return (
                    <button
                      type="button"
                      key="elective"
                      className="column"
                      data-open
                      style={size}
                      aria-label={`Choose an elective in Year ${stage}`}
                      onClick={() => onYear(stage)}
                    >
                      {inside}
                      <span className="column-name" data-width={widthOf(credits)}>Elective</span>
                    </button>
                  )
                }
                return (
                  <button
                    type="button"
                    key={module.code}
                    className="column"
                    data-open={!grade || undefined}
                    data-failed={(grade && !isPass(grade)) || undefined}
                    data-short={(block !== undefined && block < SHORT) || undefined}
                    data-low={(block !== undefined && block < 40) || undefined}
                    style={size}
                    aria-label={describe(module, grade)}
                    onClick={() => onOpen(module)}
                    onPointerEnter={(event) => event.pointerType === 'mouse' && onPoint(module)}
                    onPointerLeave={() => onPoint(null)}
                    onFocus={() => onPoint(module)}
                    onBlur={() => onPoint(null)}
                  >
                    {inside}
                    <span className="column-name" data-width={widthOf(credits)}>
                      {credits >= 60 ? module.title : module.code}
                    </span>
                  </button>
                )
              })}
              {savedGpa !== null && <span className="level level-saved" style={style({ '--at': percent(savedGpa) })} />}
              <span className="level" data-empty={overall === null || undefined} style={style({ '--at': percent(overall ?? 0) })}>
                {index === years.length - 1 && overall !== null && <b aria-hidden="true">{overall.toFixed(2)}</b>}
              </span>
            </div>
            <button type="button" className="chart-label" onClick={() => onYear(stage)}>
              <b>Year {stage}</b>
              <span>{average === null ? `${STAGE_CREDITS} credits` : `GPA ${average.toFixed(2)}`}</span>
              <span className="visually-hidden">
                , {creditsEarned(inStage, grades)} of {STAGE_CREDITS} credits earned
              </span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
