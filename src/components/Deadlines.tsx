import { useState } from 'react'
import { daysUntil, toCalendar } from '../lib/calendar'
import { download } from '../lib/download'
import { modules } from '../lib/modules'
import type { Deadline } from '../lib/storage'
import { Dialog } from './Dialog'

interface Props {
  deadlines: Deadline[]
  current: string[]
  onChange: (deadlines: Deadline[]) => void
}

function timeLeft(date: string) {
  const days = daysUntil(date)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`
  return `${days} days left`
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export function Deadlines({ deadlines, current, onChange }: Props) {
  const [adding, setAdding] = useState(false)
  const sorted = [...deadlines].sort((a, b) => a.date.localeCompare(b.date))

  return (
    <section className="sheet deadlines" aria-labelledby="deadlines-title">
      <h2 id="deadlines-title">Deadlines</h2>
      {!sorted.length && <p className="note">Add due dates to see what's next.</p>}
      <ul>
        {sorted.map((deadline) => (
          <li key={deadline.id} data-late={daysUntil(deadline.date) < 0 || undefined}>
            <p>
              <strong>{timeLeft(deadline.date)}</strong>
              <span className="note">{formatDate(deadline.date)}</span>
            </p>
            <p>
              {deadline.title}
              <span className="note">{modules.find((m) => m.code === deadline.code)?.title ?? deadline.code}</span>
            </p>
            <button
              type="button"
              aria-label={`Done: ${deadline.title}`}
              onClick={() => onChange(deadlines.filter((d) => d.id !== deadline.id))}
            >
              Done
            </button>
          </li>
        ))}
      </ul>
      <div className="actions">
        <button type="button" onClick={() => setAdding(true)}>
          Add deadline
        </button>
        {deadlines.length > 0 && (
          <button
            type="button"
            className="quiet"
            onClick={() => download('deadlines.ics', toCalendar(sorted), 'text/calendar')}
          >
            Export to calendar
          </button>
        )}
      </div>
      {adding && (
        <AddDeadline
          current={current}
          onAdd={(deadline) => {
            onChange([...deadlines, deadline])
            setAdding(false)
          }}
          onClose={() => setAdding(false)}
        />
      )}
    </section>
  )
}

interface AddProps {
  current: string[]
  onAdd: (deadline: Deadline) => void
  onClose: () => void
}

function AddDeadline({ current, onAdd, onClose }: AddProps) {
  // Modules being taken now are the likeliest choice, so they come first.
  const options = [...modules].sort((a, b) => Number(current.includes(b.code)) - Number(current.includes(a.code)))
  const [code, setCode] = useState(options[0].code)
  const suggestions = new Set(modules.find((m) => m.code === code)!.assessments.map((a) => a.type))

  return (
    <Dialog title="Add deadline" onClose={onClose}>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const title = String(data.get('title')).trim()
          if (title) onAdd({ id: crypto.randomUUID(), code, title, date: String(data.get('date')) })
        }}
      >
        <label>
          Module
          <select value={code} onChange={(event) => setCode(event.target.value)}>
            {options.map((module) => (
              <option key={module.code} value={module.code}>
                {module.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          What's due
          <input name="title" list="deadline-titles" required pattern=".*\S.*" maxLength={80} autoComplete="off" />
        </label>
        <datalist id="deadline-titles">
          {[...suggestions].map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
        <label>
          Date
          <input name="date" type="date" required max="9999-12-31" />
        </label>
        <button type="submit" className="primary">Add deadline</button>
      </form>
    </Dialog>
  )
}
