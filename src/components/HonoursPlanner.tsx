import { useState } from 'react'
import { HONOURS_NAMES, honoursRoutes } from '../lib/gpa'
import { modules } from '../lib/modules'
import { overview } from '../lib/overview'
import type { SavedState } from '../lib/storage'
import { Dialog } from './Dialog'

export function HonoursPlanner({ state, onClose }: { state: SavedState; onClose: () => void }) {
  const { counted } = overview(state)
  const plans = HONOURS_NAMES.map((name) => ({ name, ...honoursRoutes(name, counted, state.grades) }))
  const [chosen, setChosen] = useState(() => plans.find(({ routes }) => routes.length)?.name ?? 'First')
  const { open, routes } = plans.find(({ name }) => name === chosen)!

  return (
    <Dialog title="Plan your honours class" onClose={onClose}>
      <div className="choices" role="radiogroup" aria-label="Honours class">
        {HONOURS_NAMES.map((name) => (
          <label key={name}>
            <input type="radio" name="honours" checked={name === chosen} onChange={() => setChosen(name)} />
            {name}
          </label>
        ))}
      </div>

      {!routes.length && <p>Out of reach with your Year 4 grades so far.</p>}
      {routes.length > 0 && !open.length && <p>Your Year 4 grades are high enough for this class.</p>}
      {routes.length > 0 && open.length > 0 && (
        <>
          <p>
            {routes.length > 1
              ? 'Any one of these sets of Year 4 grades is enough. Higher grades count too.'
              : 'These Year 4 grades are enough. Higher grades count too.'}
          </p>
          <div className="table-scroll">
            <table className="routes">
              <thead>
                <tr>
                  <th scope="col">Module</th>
                  {routes.map((_, index) => (
                    <th key={index} scope="col">
                      {routes.length > 1 ? `Set ${index + 1}` : 'Grade'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {open.map(({ code, credits }, index) => (
                  <tr key={code}>
                    <th scope="row">
                      {modules.find((m) => m.code === code)?.title ?? 'Your elective'}
                      <span className="note"> {credits} credits</span>
                    </th>
                    {routes.map((route, set) => (
                      <td key={set} data-grade={route[index]}>
                        {route[index]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="note">
        Only first attempts count towards your class, and you must pass every Year 4 module to get honours.
      </p>
    </Dialog>
  )
}
