import { useEffect, useState } from 'react'
import { Deadlines } from './components/Deadlines'
import { HonoursPlanner } from './components/HonoursPlanner'
import { Masthead } from './components/Masthead'
import { ModuleDetails } from './components/ModuleDetails'
import { ModuleList } from './components/ModuleList'
import { PrintResults } from './components/PrintResults'
import { Settings } from './components/Settings'
import { Summary } from './components/Summary'
import { IncomingTransfer } from './components/Transfer'
import { Welcome } from './components/Welcome'
import { WhatIfBar } from './components/WhatIfBar'
import { courseUrl, fetchedOn, type Module } from './lib/modules'
import { overview } from './lib/overview'
import { savePicture } from './lib/picture'
import { setGrade, setPart, setResit, type Results } from './lib/results'
import { loadState, saveState, STORAGE_KEY, type SavedState } from './lib/storage'
import { isTransfer, readTransfer } from './lib/transfer'

const dataDate = new Date(fetchedOn).toLocaleDateString('en-GB', { dateStyle: 'long' })

export function App() {
  const [saved, setSaved] = useState(loadState)
  /** Grades being tried out in what-if mode, which aren't saved. */
  const [draft, setDraft] = useState<Results | null>(null)
  /** Undefined until the page is opened from a transfer link. Null if that link was damaged. */
  const [incoming, setIncoming] = useState<SavedState | null>()
  const [saveFailed, setSaveFailed] = useState(false)
  /** The year picked on the chart. A new object each time, so the same year can be picked again. */
  const [goTo, setGoTo] = useState<{ stage: number } | null>(null)
  const [openModule, setOpenModule] = useState<Module | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [plannerOpen, setPlannerOpen] = useState(false)
  const [pictureFailed, setPictureFailed] = useState(false)
  const state: SavedState = draft ? { ...saved, ...draft } : saved
  /** Someone with nothing saved sees how the page works instead of an empty chart. */
  const isNew = !draft && !Object.keys(saved.grades).length && saved.target === null

  useEffect(() => setSaveFailed(!saveState(saved)), [saved])

  // Pick up changes made in another tab, so an old tab can't overwrite them.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setSaved(loadState())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    const receive = () => {
      const { hash, pathname } = location
      if (!isTransfer(hash)) return
      // Take the grades out of the address bar and the browser's history.
      history.replaceState(null, '', pathname)
      void readTransfer(hash).then(setIncoming)
    }
    receive()
    window.addEventListener('hashchange', receive)
    return () => window.removeEventListener('hashchange', receive)
  }, [])

  const update = (changes: Partial<SavedState>) => setSaved((current) => ({ ...current, ...changes }))

  const updateResults = (change: (results: Results) => Results) => {
    if (draft) {
      setDraft(change(draft))
      return
    }
    // Ask the browser not to clear this site's data when it runs low on space.
    if (!Object.keys(saved.grades).length) void navigator.storage?.persist?.().catch(() => {})
    update(change(saved))
  }

  const startWhatIf = () => {
    const { grades, resits, parts, electives } = saved
    setDraft({ grades, resits, parts, electives })
  }

  return (
    <>
      <Masthead gpa={overview(state).gpa} onSettings={draft ? null : () => setSettingsOpen(true)} />

      {saveFailed && (
        <p className="alert wrap" role="alert">
          Your browser isn't saving your grades. Turn off private browsing or free up space, or export a backup from
          Settings before you close this page.
        </p>
      )}

      <main>
        {isNew ? (
          <Welcome />
        ) : (
          <Summary
            state={state}
            saved={draft && saved}
            onTargetChange={(target) => update({ target })}
            onOpen={setOpenModule}
            onYear={(stage) => setGoTo({ stage })}
          />
        )}
        <div className="tools wrap">
          <p>
            This GPA isn't official. This site is a fun project to give you an idea of your GPA and help you plan for the
            future.
          </p>
          <div className="actions">
            {!draft && (
              <button type="button" className={isNew ? undefined : 'primary'} onClick={startWhatIf}>
                What if?
              </button>
            )}
            <button type="button" onClick={() => setPlannerOpen(true)}>
              Plan honours
            </button>
            {!draft && !isNew && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPictureFailed(false)
                    savePicture(saved).catch((error) => {
                      console.error(error)
                      setPictureFailed(true)
                    })
                  }}
                >
                  Save picture
                </button>
                <button type="button" onClick={() => print()}>
                  Print
                </button>
              </>
            )}
          </div>
          <p role="status">{pictureFailed && "Your browser couldn't make the picture."}</p>
        </div>
        <div className="desk wrap">
          <Deadlines
            deadlines={saved.deadlines}
            current={saved.current}
            onChange={(deadlines) => update({ deadlines })}
          />
          <ModuleList
            state={state}
            goTo={goTo}
            onGrade={(code, grade) => updateResults((results) => setGrade(results, code, grade))}
            onResit={(code, grade) => updateResults((results) => setResit(results, code, grade))}
            onElective={(group, code) =>
              updateResults((results) => ({ ...results, electives: { ...results.electives, [group]: code } }))
            }
            onCurrent={(current) => update({ current })}
            onOpen={setOpenModule}
          />
        </div>
      </main>

      <footer className="wrap">
        <details>
          <summary>How this is worked out</summary>
          <ul>
            <li>
              GPA is the average of your grade points, weighted by credits. RGU doesn't publish a GPA scale, so you can
              change the points in Settings.
            </li>
            <li>
              A resit replaces the failed grade in your GPA, because RGU puts the grade you get on your transcript. When
              RGU decides awards, a resit counts as a D at most.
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

      {draft && (
        <WhatIfBar
          saved={saved}
          tried={state}
          onKeep={() => {
            update(draft)
            setDraft(null)
          }}
          onDiscard={() => setDraft(null)}
        />
      )}
      <PrintResults state={saved} />

      {openModule && (
        <ModuleDetails
          module={openModule}
          part={state.parts[openModule.code]}
          onPart={(part) => updateResults((results) => setPart(results, openModule, part))}
          onClose={() => setOpenModule(null)}
        />
      )}
      {plannerOpen && <HonoursPlanner state={state} onClose={() => setPlannerOpen(false)} />}
      {settingsOpen && <Settings state={saved} onChange={setSaved} onClose={() => setSettingsOpen(false)} />}
      {incoming !== undefined && (
        <IncomingTransfer
          saved={saved}
          incoming={incoming}
          onReplace={(state) => {
            setSaved(state)
            setDraft(null)
            setIncoming(undefined)
          }}
          onClose={() => setIncoming(undefined)}
        />
      )}
    </>
  )
}
