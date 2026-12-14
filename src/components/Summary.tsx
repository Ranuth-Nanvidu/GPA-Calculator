import { useState } from 'react'
import { describe } from '../lib/chart'
import {
  creditsGraded,
  DEGREE_CREDITS,
  STAGE_CREDITS,
  targetAverage,
  type Honours,
  type TargetResult,
} from '../lib/gpa'
import type { Module } from '../lib/modules'
import { formatGpa, overview } from '../lib/overview'
import type { SavedState } from '../lib/storage'
import { Figure } from './Figure'
import { GradeChart } from './GradeChart'
import { NumberField } from './NumberField'

interface Props {
  state: SavedState
  /** What's saved, while other grades are being tried out. */
  saved: SavedState | null
  onTargetChange: (target: number | null) => void
  onOpen: (module: Module) => void
  onYear: (stage: number) => void
}

function honoursNote(result: Honours | null) {
  if (!result) return 'Needs a Year 4 grade'
  if (result.hasFailedModule) return 'If you pass all of Year 4'
  if (result.gradedCredits < STAGE_CREDITS) return `So far, from ${result.gradedCredits} Year 4 credits`
  return 'From all your Year 4 grades'
}

function targetNote(result: TargetResult) {
  switch (result.kind) {
    case 'needed':
      return `You need an average of ${result.average.toFixed(2)} in your remaining ${result.credits} credits.`
    case 'out-of-reach':
      return `Out of reach. The highest you can finish on is ${result.best.toFixed(2)}.`
    case 'secured':
      return 'You will reach this whatever your remaining grades are.'
    case 'finished':
      return 'All your modules are graded.'
  }
}

export function Summary({ state, saved, onTargetChange, onOpen, onYear }: Props) {
  const [pointed, setPointed] = useState<Module | null>(null)
  const { points, target } = state
  const { counted, grades, earned, gpa: overall, honours } = overview(state)
  const result = target === null ? null : targetAverage(counted, grades, points, target)

  return (
    <section className="summary wrap" aria-label="Summary">
      <div className="cover">
        <div className="headline" id="gpa">
          <output className="gpa">
            <Figure value={formatGpa(overall)} />
          </output>
          <div>
            <h2>GPA</h2>
            <p>
              {overall === null
                ? 'Choose a grade to see it'
                : `Out of ${Math.max(...Object.values(points))}, from ${creditsGraded(counted, grades)} graded credits`}
            </p>
          </div>
        </div>
        <dl className="name-label">
          <div>
            <dt>Credits earned</dt>
            <dd>
              <strong>{earned}</strong> of {DEGREE_CREDITS}
            </dd>
          </div>
          <div>
            <dt>Honours class</dt>
            <dd>
              {honours && <strong>{honours.name ?? 'None'}</strong>} {honoursNote(honours)}
            </dd>
          </div>
          <div>
            <dt>Target GPA</dt>
            <dd>
              <NumberField label="Target GPA" hideLabel value={target} onChange={onTargetChange} />
              <span aria-live="polite">{result ? targetNote(result) : 'Enter a GPA to see the average you need.'}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="sheet chart-sheet">
        <GradeChart
          counted={counted}
          grades={grades}
          points={points}
          gpa={overall}
          savedGpa={saved && overview(saved).gpa}
          needed={result?.kind === 'needed' ? result.average : null}
          onOpen={onOpen}
          onPoint={setPointed}
          onYear={onYear}
        />
        <p className="note" aria-hidden={pointed ? true : undefined}>
          {pointed
            ? describe(pointed, grades[pointed.code])
            : 'Each square is 15 credits wide. The line across is your GPA, the average height of the coloured squares.'}
        </p>
      </div>
    </section>
  )
}
