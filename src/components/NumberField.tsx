import { useState } from 'react'

interface Props {
  label: string
  /** For a field whose label is already on the page beside it. */
  hideLabel?: boolean
  value: number | null
  onChange: (value: number | null) => void
}

/** Keeps what is being typed until the field loses focus, so "3." isn't rewritten to "3". */
export function NumberField({ label, hideLabel, value, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="number-field">
      <span className={hideLabel ? 'visually-hidden' : undefined}>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={draft ?? value ?? ''}
        onChange={(event) => {
          const text = event.target.value
          setDraft(text)
          if (text === '') onChange(null)
          else if (Number(text) >= 0) onChange(Number(text))
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}
