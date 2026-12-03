import { useState } from 'react'
import { GRADES } from '../lib/gpa'
import { parseState, type SavedState } from '../lib/storage'
import { Dialog } from './Dialog'
import { NumberField } from './NumberField'

interface Props {
  state: SavedState
  onChange: (state: SavedState) => void
  onClose: () => void
}

function downloadBackup(state: SavedState) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'gpa-backup.json'
  link.click()
  URL.revokeObjectURL(url)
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

      <h3>Backup</h3>
      <p className="note">
        Your grades are saved in this browser only. Use a backup file to move them to another device. Importing replaces
        the grades here.
      </p>
      <div className="actions">
        <button type="button" onClick={() => downloadBackup(state)}>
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
                onChange({ ...state, grades: {} })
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
