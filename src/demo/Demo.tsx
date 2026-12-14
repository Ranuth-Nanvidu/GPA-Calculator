import { useMemo } from 'react'
import { GradeChart } from '../components/GradeChart'
import { GradePicker } from '../components/GradePicker'
import { Figure } from '../components/Figure'
import { countedModules, GRADES, gpa, type Grade, type Grades } from '../lib/gpa'
import { modules } from '../lib/modules'
import { formatGpa } from '../lib/overview'
import { DEFAULT_POINTS } from '../lib/storage'
import { Stage } from './kit/stage'
import type { Act } from './kit/act'
import './demo.css'

// Three grades are chosen in Year 1, and the squares and the GPA follow each one. The last is the point of it:
// changing one wide module from C to A moves the GPA by a whole point.
// Everything here is the page's own components, so the demo can't drift from the real thing.

interface Scene {
  grades: Grades
}

const YEAR = 1
const counted = countedModules(modules, {}).filter((m) => m.stage === YEAR)
const [programming, databases, systems] = counted
const rows = [programming, databases, systems]
const nothing = () => {}

const start: Scene = { grades: { [programming.code]: 'C' } }
const end: Scene = { grades: { [programming.code]: 'A', [databases.code]: 'A', [systems.code]: 'B' } }

async function script(a: Act<Scene>) {
  let { grades } = start
  const choose = async (code: string, grade: Grade) => {
    const at = { at: code, x: (GRADES.indexOf(grade) + 0.5) / GRADES.length, y: 0.55 }
    await a.move(at)
    await a.click(at)
    grades = { ...grades, [code]: grade }
    a.set({ grades })
  }
  await a.wait(1400)
  await choose(databases.code, 'A')
  await a.wait(1000)
  await choose(systems.code, 'B')
  await a.wait(1200)
  await choose(programming.code, 'A')
  a.mark('payoff')
  await a.wait(500)
  // Off the letters, so the result can be read.
  await a.move({ at: systems.code, x: 0.5, y: 1.4 })
}

export interface DemoProps {
  /** False shows the finished frame. */
  playing: boolean
  /** Must stay the same between renders, because the stage starts again when its script changes. */
  onEnd: () => void
}

export default function Demo({ playing, onEnd }: DemoProps) {
  const run = useMemo(
    () => async (a: Act<Scene>) => {
      await script(a)
      onEnd()
    },
    [onEnd],
  )

  return (
    <Stage<Scene>
      width={672}
      height={464}
      compact={{ below: 600, width: 358, height: 420 }}
      initial={playing ? start : end}
      poster={end}
      script={playing ? run : undefined}
      play="once"
      cursor={playing ? { at: { x: 330, y: 440 }, idle: 1200 } : undefined}
      className="demo-stage"
    >
      {({ grades }) => {
        const overall = gpa(counted, grades, DEFAULT_POINTS)
        return (
          <div className="sheet demo-sheet">
            <div className="demo-top">
              <GradeChart
                counted={counted}
                grades={grades}
                points={DEFAULT_POINTS}
                gpa={overall}
                savedGpa={null}
                needed={null}
                years={[YEAR]}
                onOpen={nothing}
                onPoint={nothing}
                onYear={nothing}
              />
              <div className="demo-gpa">
                <Figure value={formatGpa(overall)} />
                <b>GPA</b>
              </div>
            </div>
            {rows.map(({ code, title, credits }) => (
              <div className="demo-row" key={code}>
                <div>
                  <b>{title}</b>
                  <span>{credits} credits</span>
                </div>
                <div data-target={code} data-cursor="pointer">
                  <GradePicker label={title} name={`demo-${code}`} value={grades[code]} onChange={nothing} />
                </div>
              </div>
            ))}
          </div>
        )
      }}
    </Stage>
  )
}
