import { modules } from './modules'
import type { Deadline } from './storage'

const DAY = 24 * 60 * 60 * 1000

/** Whole days from today, in the reader's own time zone. Negative once the date has passed. */
export const daysUntil = (date: string, now = new Date()) =>
  Math.round((Date.parse(date) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY)

const compact = (date: Date) => date.toISOString().slice(0, 10).replaceAll('-', '')
const escape = (text: string) => text.replace(/[\\;,]/g, (character) => `\\${character}`).replace(/\r?\n/g, '\\n')

/** Calendar files allow 75 bytes a line. Longer lines continue after a space. */
function fold(line: string) {
  let folded = ''
  let length = 0
  for (const character of line) {
    const size = new TextEncoder().encode(character).length
    if (length + size > 75) {
      folded += '\r\n '
      length = 1
    }
    folded += character
    length += size
  }
  return folded
}

/** An iCalendar file of all-day events. Fixed IDs let a calendar update events it already has. */
export function toCalendar(deadlines: Deadline[], now = new Date()): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`
  const events = deadlines.flatMap(({ id, code, title, date }) => {
    const module = modules.find((m) => m.code === code)
    return [
      'BEGIN:VEVENT',
      `UID:${escape(id)}@gpa-calculator`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(new Date(date))}`,
      `DTEND;VALUE=DATE:${compact(new Date(Date.parse(date) + DAY))}`,
      `SUMMARY:${escape(`${title}: ${module?.title ?? code}`)}`,
      'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GPA calculator//EN', ...events, 'END:VCALENDAR', '']
    .map(fold)
    .join('\r\n')
}
