import { useState } from 'react'
import {
  creditsGraded,
  DEGREE_CREDITS,
  STAGE_CREDITS,
  targetAverage,
  type Honours,
  type TargetResult,
} from '../lib/gpa'
import type { Module } from '../lib/modules'
import { overview } from '../lib/overview'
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

export function Summary({ state, onTargetChange, onOpen }: Props) {
  const [pointed, setPointed] = useState<Module | null>(null)
  const { electives, points, target } = state
  const { counted, grades, earned, gpa: overall, honours: honoursResult } = overview(state)

  return (
    <section className="summary" aria-label="Summary">
      <div className="hall">
        <div className="hall-view">
          <Vault grades={grades} electives={electives} points={points} onOpen={onOpen} onPoint={setPointed} />
          <div className="headline">
            <h2>GPA</h2>
            <output className="gpa">{overall === null ? '–' : overall.toFixed(2)}</output>
          </div>
        </div>
      </div>

      <dl className="tondi">
        <div>
          <dt>Credits earned</dt>
          <dd className="figure">{earned}</dd>
          <dd>of {DEGREE_CREDITS}</dd>
        </div>
        <div>
          <dt>Honours class</dt>
          <dd className="figure">{honoursResult ? (honoursResult.name ?? 'None') : '–'}</dd>
          <dd>{honoursNote(honoursResult)}</dd>
        </div>
      </dl>

      <div className="caption wrap">
        <p className="lead">
          {overall === null
            ? 'Add a grade below to see your GPA.'
            : `Your GPA is out of ${Math.max(...Object.values(points))}, from ${creditsGraded(counted, grades)} graded credits.`}
        </p>
        <p>
          This GPA isn't official. This site is a fun project to give you an idea of your GPA and help you plan for the
          future.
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
        <div className="target">
          <NumberField label="Target GPA" value={target} onChange={onTargetChange} />
          <p aria-live="polite">
            {target === null
              ? 'Enter a GPA to see the average you need.'
              : targetNote(targetAverage(counted, grades, points, target))}
          </p>
        </div>
      </div>
    </section>
  )
}
