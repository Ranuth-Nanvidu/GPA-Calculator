import { useState } from 'react'
import { GRADES } from '../lib/gpa'
import { download } from '../lib/download'
import { parseState, type SavedState } from '../lib/storage'
import { Dialog } from './Dialog'
import { NumberField } from './NumberField'
import { Transfer } from './Transfer'

interface Props {
  state: SavedState
  onChange: (state: SavedState) => void
  onClose: () => void
}

export function Settings({ state, onChange, onClose }: Props) {
  const [message, setMessage] = useState('')
  const [confirmingClear, setConfirmingClear] = useState(false)

  const importBackup = async (file: File) => {
    const imported = parseState(await file.text())
    if (!imported) {
      setMessage("That file isn't a backup from this app. Your grades haven't changed.")
      return
    }
    onChange(imported)
    setMessage(`Backup imported. Grades loaded: ${Object.keys(imported.grades).length}.`)
  }

  return (
    <Dialog title="Settings" onClose={onClose}>
      <h3>Grade points</h3>
      <div className="points">
        {GRADES.map((grade) => (
          <NumberField
            key={grade}
            label={grade}
            value={state.points[grade]}
            onChange={(value) => value !== null && onChange({ ...state, points: { ...state.points, [grade]: value } })}
          />
        ))}
      </div>

      <h3>Move to another device</h3>
      <Transfer state={state} />

      <h3>Backup</h3>
      <p className="note">
        Your grades are saved in this browser only, so keep a copy. Importing a backup replaces everything here.
      </p>
      <div className="actions">
        <button type="button" onClick={() => download('gpa-backup.json', JSON.stringify(state, null, 2), 'application/json')}>
          Export backup
        </button>
        <label className="button">
          Import backup
          <input
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void importBackup(file)
            }}
          />
        </label>
      </div>

      <h3>Clear grades</h3>
      {confirmingClear ? (
        <>
          <p>This removes every grade and can't be undone.</p>
          <div className="actions">
            <button
              type="button"
              className="danger"
              onClick={() => {
                onChange({ ...state, grades: {}, resits: {}, parts: {} })
                setConfirmingClear(false)
                setMessage('All grades cleared.')
              }}
            >
              Clear all grades
            </button>
            <button type="button" onClick={() => setConfirmingClear(false)}>
              Keep my grades
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setConfirmingClear(true)}>
          Clear all grades…
        </button>
      )}
      <p role="status" className="status">
        {message}
      </p>
    </Dialog>
  )
}
