import { useEffect, useState } from 'react'
import { ModuleDetails } from './components/ModuleDetails'
import { ModuleList } from './components/ModuleList'
import { Settings } from './components/Settings'
import { Summary } from './components/Summary'
import type { Grade } from './lib/gpa'
import { courseUrl, fetchedOn, type Module } from './lib/modules'
import { loadState, saveState, STORAGE_KEY, type SavedState } from './lib/storage'

const dataDate = new Date(fetchedOn).toLocaleDateString('en-GB', { dateStyle: 'long' })

export function App() {
  const [state, setState] = useState(loadState)
  const [saveFailed, setSaveFailed] = useState(false)
  const [openModule, setOpenModule] = useState<Module | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => setSaveFailed(!saveState(state)), [state])

  // Pick up changes made in another tab, so an old tab can't overwrite them.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setState(loadState())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const update = (changes: Partial<SavedState>) => setState((current) => ({ ...current, ...changes }))

  const setGrade = (code: string, grade: Grade | null) => {
    // Ask the browser not to clear this site's data when it runs low on space.
    if (!Object.keys(state.grades).length) void navigator.storage?.persist?.().catch(() => {})
    const { [code]: _, ...others } = state.grades
    update({ grades: grade ? { ...others, [code]: grade } : others })
  }

  return (
    <>
      <header className="masthead wrap">
        <div>
          <h1>GPA calculator</h1>
          <p>BSc (Hons) Artificial Intelligence and Data Science, IIT</p>
        </div>
        <button type="button" onClick={() => setSettingsOpen(true)}>
          Settings
        </button>
      </header>

      {saveFailed && (
        <p className="alert wrap" role="alert">
          Your browser isn't saving your grades. Turn off private browsing or free up space, or export a backup from
          Settings before you close this page.
        </p>
      )}

      <main>
        <Summary state={state} onTargetChange={(target) => update({ target })} onOpen={setOpenModule} />
        <ModuleList
          state={state}
          onGrade={setGrade}
          onElective={(group, code) => update({ electives: { ...state.electives, [group]: code } })}
          onOpen={setOpenModule}
        />
      </main>

      <footer className="wrap">
        <details>
          <summary>How this is worked out</summary>
          <ul>
            <li>
              GPA is the average of your grade points, weighted by credits. RGU doesn't publish a GPA scale, so you can
              change the points in Settings.
            </li>
            <li>English Communication Skills is left out because its credits don't count towards the degree.</li>
            <li>
              Honours class follows RGU Regulation A4 (2026-27). It depends on how many Year 4 credits you get at each
              grade on your first attempt, not on GPA. RGU lets courses count Year 3 for up to 20%. This course's page
              doesn't mention it, so ask IIT if you need to be sure.
            </li>
          </ul>
        </details>
        <p>
          Module details are from <a href={courseUrl}>RGU's course page</a>, read on {dataDate}. This isn't an official
          RGU or IIT site.
        </p>
      </footer>

      {openModule && <ModuleDetails module={openModule} onClose={() => setOpenModule(null)} />}
      {settingsOpen && <Settings state={state} onChange={setState} onClose={() => setSettingsOpen(false)} />}
    </>
  )
}
