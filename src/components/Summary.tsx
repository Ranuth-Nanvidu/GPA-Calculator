import { useState } from 'react'
import {
  countedModules,
  creditsEarned,
  creditsGraded,
  DEGREE_CREDITS,
  gpa,
  honours,
  STAGE_CREDITS,
  targetAverage,
  type Honours,
  type TargetResult,
} from '../lib/gpa'
import { modules, type Module } from '../lib/modules'
import type { SavedState } from '../lib/storage'
import { NumberField } from './NumberField'
import { describe, Vault } from './Vault'

const LEGEND = [
  ['A', 'A'],
  ['B', 'B'],
  ['C', 'C'],
  ['D', 'D'],
  ['E', 'Fail'],
  [undefined, 'Not graded'],
] as const

interface Props {
  state: SavedState
  onTargetChange: (target: number | null) => void
  onOpen: (module: Module) => void
}

function honoursNote(result: Honours | null) {
  if (!result) return 'Appears when you add a Year 4 grade.'
  if (result.hasFailedModule) return 'You must pass every Year 4 module to get honours.'
  if (result.gradedCredits < STAGE_CREDITS)
    return `Provisional, from ${result.gradedCredits} of ${STAGE_CREDITS} Year 4 credits.`
  return 'From all your Year 4 grades.'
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

export function Summary({ state, onTargetChange, onOpen }: Props) {
  const [pointed, setPointed] = useState<Module | null>(null)
  const { grades, electives, points, target } = state
  const counted = countedModules(modules, electives)
  const overall = gpa(counted, grades, points)
  const honoursResult = honours(counted, grades)

  return (
    <section aria-label="Summary">
      <div className="hall">
        <div className="hall-view">
          <Vault grades={grades} electives={electives} points={points} onOpen={onOpen} onPoint={setPointed} />
          <div className="headline">
            <h2>GPA</h2>
            <output className="gpa">{overall === null ? '–' : overall.toFixed(2)}</output>
          </div>
        </div>
      </div>

      <div className="caption wrap">
        <p>
          {overall === null
            ? 'Add a grade below to see your GPA.'
            : `Your GPA is out of ${Math.max(...Object.values(points))}, from ${creditsGraded(counted, grades)} graded credits.`}
        </p>
        <p className="note" aria-hidden={pointed ? true : undefined}>
          {pointed ? describe(pointed, grades) : 'Each arch is a year. Each stone is a module, sized by its credits.'}
        </p>
        <ul className="legend">
          {LEGEND.map(([grade, label]) => (
            <li key={label}>
              <i data-grade={grade} />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <dl className="facts wrap">
        <div>
          <dt>Credits earned</dt>
          <dd>
            {creditsEarned(counted, grades)} <small>of {DEGREE_CREDITS}</small>
          </dd>
          <dd className="note">Grade D or better earns the credits.</dd>
        </div>
        <div>
          <dt>Honours class</dt>
          <dd>{honoursResult ? (honoursResult.name ?? 'Below a Third') : '–'}</dd>
          <dd className="note">{honoursNote(honoursResult)}</dd>
        </div>
        <div>
          <dt>Target GPA</dt>
          <dd>
            <NumberField label="Target GPA" value={target} onChange={onTargetChange} />
          </dd>
          <dd className="note" aria-live="polite">
            {target === null
              ? 'Enter a GPA to see the average you need.'
              : targetNote(targetAverage(counted, grades, points, target))}
          </dd>
        </div>
      </dl>
    </section>
  )
}
