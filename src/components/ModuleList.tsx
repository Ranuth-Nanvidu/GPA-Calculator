import { useState } from 'react'
import { countedModules, creditsEarned, gpa, STAGE_CREDITS, type Grade } from '../lib/gpa'
import { modules, stages, type Module } from '../lib/modules'
import type { SavedState } from '../lib/storage'
import { GradePicker } from './GradePicker'
import { YearArch } from './Vault'

interface Props {
  state: SavedState
  onGrade: (code: string, grade: Grade | null) => void
  onElective: (group: string, code: string) => void
  onOpen: (module: Module) => void
}

export function ModuleList({ state, onGrade, onElective, onOpen }: Props) {
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const matches = modules.filter((m) => `${m.code} ${m.title}`.toLowerCase().includes(search))
  const counted = countedModules(modules, state.electives)

  const row = (module: Module) => {
    const { code, title, credits, semester, electiveGroup } = module
    const chosen = !electiveGroup || state.electives[electiveGroup] === code
    return (
      <li key={code} className="module" data-inactive={!chosen || undefined}>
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
        <GradePicker
          label={`Grade for ${code} ${title}`}
          name={`grade-${code}`}
          value={state.grades[code]}
          disabled={!chosen}
          onChange={(grade) => onGrade(code, grade)}
        />
      </li>
    )
  }

  return (
    <section className="wrap" aria-labelledby="modules-title">
      <div className="modules-head">
        <div>
          <h2 id="modules-title">Modules</h2>
          <p className="note">Choose a grade to add it. Choose it again to remove it.</p>
        </div>
        <input
          type="search"
          aria-label="Search modules"
          placeholder="Search by code or name"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {!matches.length && <p className="empty">No modules match “{query}”.</p>}
      {stages.map((stage) => {
        const visible = matches.filter((m) => m.stage === stage)
        if (!visible.length) return null
        const inStage = counted.filter((m) => m.stage === stage)
        const average = gpa(inStage, state.grades, state.points)
        return (
          <section key={stage} className="year">
            <header>
              <YearArch stage={stage} counted={counted} grades={state.grades} />
              <h3>Year {stage}</h3>
              <p>
                {average !== null && <strong>GPA {average.toFixed(2)}</strong>}
                <span className="note">
                  {creditsEarned(inStage, state.grades)} of {STAGE_CREDITS} credits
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
