import { useState } from 'react'
import { GRADES, type Grade } from '../lib/gpa'
import { modules, stages, type Module } from '../lib/modules'
import type { SavedState } from '../lib/storage'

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

  const row = (module: Module) => {
    const { code, title, credits, semester, electiveGroup } = module
    const chosen = !electiveGroup || state.electives[electiveGroup] === code
    const grade = state.grades[code]
    return (
      <li key={code} className="module" data-inactive={!chosen || undefined}>
        <span className="module-code">{code}</span>
        <div className="module-name">
          <button type="button" className="link" onClick={() => onOpen(module)}>
            {title}
          </button>
          <span className="note">
            {credits} credits, starts in semester {semester}
            {!module.countsTowardsAward && ', not counted in GPA'}
          </span>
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
        <select
          className="grade"
          aria-label={`Grade for ${code} ${title}`}
          value={grade ?? ''}
          disabled={!chosen}
          onChange={(event) => onGrade(code, (event.target.value || null) as Grade | null)}
        >
          <option value="">Not graded</option>
          {GRADES.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </li>
    )
  }

  return (
    <section className="wrap" aria-labelledby="modules-title">
      <div className="modules-head">
        <h2 id="modules-title">Modules</h2>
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
        const inStage = matches.filter((m) => m.stage === stage)
        if (!inStage.length) return null
        return (
          <section key={stage} className="year">
            <h3>
              <span>
                Year <b>{stage}</b>
              </span>
            </h3>
            <ul>{inStage.map(row)}</ul>
          </section>
        )
      })}
    </section>
  )
}
