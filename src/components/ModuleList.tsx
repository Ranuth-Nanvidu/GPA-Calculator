import { useEffect, useState } from 'react'
import { creditsEarned, gpa, isPass, STAGE_CREDITS, type Grade } from '../lib/gpa'
import { modules, stages, type Module } from '../lib/modules'
import { overview } from '../lib/overview'
import type { SavedState } from '../lib/storage'
import { GradePicker } from './GradePicker'
import { StarIcon } from './Icons'

interface Props {
  state: SavedState
  /** A year to show, which may be hidden by the search or the filter. */
  goTo: { stage: number } | null
  onGrade: (code: string, grade: Grade | null) => void
  onResit: (code: string, grade: Grade | null) => void
  onElective: (group: string, code: string) => void
  onCurrent: (codes: string[]) => void
  onOpen: (module: Module) => void
}

export function ModuleList({ state, goTo, onGrade, onResit, onElective, onCurrent, onOpen }: Props) {
  const { current } = state
  const [query, setQuery] = useState('')
  // Set on opening the page only, so starring the first module doesn't hide the rest.
  const [onlyCurrent, setOnlyCurrent] = useState(current.length > 0)
  // Clear the search and the filter while rendering, so the year is on the page when the effect scrolls to it.
  const [shown, setShown] = useState(goTo)
  if (goTo !== shown) {
    setShown(goTo)
    setQuery('')
    setOnlyCurrent(false)
  }
  useEffect(() => {
    if (!goTo) return
    const heading = document.getElementById(`year-${goTo.stage}-title`)
    heading?.focus({ preventScroll: true })
    heading?.closest('section')?.scrollIntoView()
  }, [goTo])

  const search = query.trim().toLowerCase()
  const filtered = !search && current.length > 0 && onlyCurrent
  const matches = modules.filter((m) =>
    filtered ? current.includes(m.code) : `${m.code} ${m.title}`.toLowerCase().includes(search),
  )
  const { counted, grades } = overview(state)

  const row = (module: Module) => {
    const { code, title, credits, semester, electiveGroup } = module
    const chosen = !electiveGroup || state.electives[electiveGroup] === code
    const first = state.grades[code]
    const starred = current.includes(code)
    return (
      <li key={code} className="module" data-inactive={!chosen || undefined}>
        <button
          type="button"
          className="star"
          aria-pressed={starred}
          aria-label={`Taking ${title} now`}
          onClick={() => {
            const codes = starred ? current.filter((c) => c !== code) : [...current, code]
            if (!codes.length) setOnlyCurrent(false)
            onCurrent(codes)
          }}
        >
          <StarIcon />
        </button>
        <div>
          <button type="button" className="link" onClick={() => onOpen(module)}>
            {title}
          </button>
          <p className="note">
            {code}, {credits} credits, starts in semester {semester}
            {!module.countsTowardsAward && ', not counted in GPA'}
          </p>
          {electiveGroup && (
            <label className="elective">
              <input
                type="radio"
                name={`elective-${electiveGroup}`}
                checked={chosen}
                onChange={() => onElective(electiveGroup, code)}
              />
              Take this elective
            </label>
          )}
        </div>
        {chosen && (
          <div className="marks">
            <GradePicker
              label={`Grade for ${code} ${title}`}
              name={`grade-${code}`}
              value={first}
              onChange={(grade) => onGrade(code, grade)}
            />
            {first && !isPass(first) && (
              <>
                <p className="note">Latest resit</p>
                <GradePicker
                  label={`Resit grade for ${code} ${title}`}
                  name={`resit-${code}`}
                  value={state.resits[code]}
                  onChange={(grade) => onResit(code, grade)}
                />
              </>
            )}
          </div>
        )}
      </li>
    )
  }

  return (
    <section className="modules" id="modules" aria-labelledby="modules-title">
      <div className="section-head">
        <div>
          <h2 id="modules-title">{filtered ? 'Taking now' : 'Modules'}</h2>
          <p>
            Choose a grade to add it. Choose it again to remove it. Star the modules you're taking now.
          </p>
        </div>
        <div className="actions">
          {current.length > 0 && !search && (
            <button type="button" onClick={() => setOnlyCurrent(!onlyCurrent)}>
              {filtered ? 'Show all modules' : 'Show taking now'}
            </button>
          )}
          <input
            type="search"
            aria-label="Search modules"
            placeholder="Search by code or name"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      {!matches.length && <p className="empty">No modules match “{query}”.</p>}
      {stages.map((stage) => {
        const visible = matches.filter((m) => m.stage === stage)
        if (!visible.length) return null
        const inStage = counted.filter((m) => m.stage === stage)
        const average = gpa(inStage, grades, state.points)
        return (
          <section key={stage} className="sheet year" id={`year-${stage}`} aria-labelledby={`year-${stage}-title`}>
            <header>
              <h3 id={`year-${stage}-title`} tabIndex={-1}>Year {stage}</h3>
              <p>
                {average !== null && <strong>GPA {average.toFixed(2)}</strong>}
                <span>
                  {creditsEarned(inStage, grades)} of {STAGE_CREDITS} credits earned
                </span>
              </p>
            </header>
            <ul>{visible.map(row)}</ul>
          </section>
        )
      })}
    </section>
  )
}
