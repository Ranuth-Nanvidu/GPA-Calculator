import { GRADES, type Grade } from '../lib/gpa'

interface Props {
  label: string
  name: string
  value: Grade | null | undefined
  disabled?: boolean
  grades?: readonly Grade[]
  onChange: (grade: Grade | null) => void
}

/** One tap sets a grade, and choosing the same grade again removes it. */
export function GradePicker({ label, name, value, disabled, grades = GRADES, onChange }: Props) {
  return (
    <div className="grades" role="radiogroup" aria-label={label}>
      {grades.map((grade) => (
        <label key={grade} data-grade={value === grade ? grade : undefined}>
          <input
            type="radio"
            name={name}
            checked={value === grade}
            disabled={disabled}
            onChange={() => onChange(grade)}
            onClick={() => value === grade && onChange(null)}
            onKeyDown={(event) => {
              // Browsers ignore Space on a radio button that is already chosen.
              if (value !== grade || ![' ', 'Backspace', 'Delete'].includes(event.key)) return
              event.preventDefault()
              onChange(null)
            }}
          />
          {grade}
        </label>
      ))}
    </div>
  )
}
