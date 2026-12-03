import { GRADES, type Grade, type Grades, type Points } from './gpa'
import type { Results } from './results'

export const STORAGE_KEY = 'gpa-cal'

export interface Deadline {
  id: string
  code: string
  title: string
  /** YYYY-MM-DD */
  date: string
}

export interface SavedState extends Results {
  version: 1
  points: Points
  target: number | null
  /** Codes of the modules being taken now. */
  current: string[]
  deadlines: Deadline[]
}

export const DEFAULT_POINTS: Points = { A: 4, B: 3, C: 2, D: 1, E: 0, F: 0, NS: 0 }

export const emptyState = (): SavedState => ({
  version: 1,
  grades: {},
  resits: {},
  parts: {},
  electives: {},
  points: { ...DEFAULT_POINTS },
  target: null,
  current: [],
  deadlines: [],
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isString = (value: unknown) => typeof value === 'string'
const isGrade = (value: unknown) => GRADES.includes(value as Grade)
const isGrades = (value: unknown): value is Grades => isRecord(value) && Object.values(value).every(isGrade)
const isPart = (value: unknown) =>
  Array.isArray(value) && value.length === 2 && value.every((grade) => grade === null || isGrade(grade))
const isDeadline = (value: unknown) =>
  isRecord(value) &&
  [value.id, value.code, value.title].every(isString) &&
  /^\d{4}-\d{2}-\d{2}$/.test(String(value.date)) &&
  !Number.isNaN(Date.parse(String(value.date)))
const isPoint = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0

/** Returns null unless the text is a complete, valid saved state. */
export function parseState(text: string): SavedState | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(value) || value.version !== 1) return null
  // The last four were added later, so older saves and backups don't have them.
  const { grades, electives, points, target, resits = {}, parts = {}, current = [], deadlines = [] } = value
  if (!isGrades(grades) || !isGrades(resits)) return null
  if (!isRecord(parts) || !Object.values(parts).every(isPart)) return null
  if (!Array.isArray(current) || !current.every(isString)) return null
  if (!Array.isArray(deadlines) || !deadlines.every(isDeadline)) return null
  if (!isRecord(electives) || !Object.values(electives).every(isString)) return null
  if (!isRecord(points) || !GRADES.every((grade) => isPoint(points[grade]))) return null
  if (target !== null && !isPoint(target)) return null
  return { version: 1, grades, resits, parts, electives, points, target, current, deadlines } as SavedState
}

export function loadState(): SavedState {
  try {
    return parseState(localStorage.getItem(STORAGE_KEY) ?? '') ?? emptyState()
  } catch {
    return emptyState()
  }
}

/** Returns false if the browser refused to save. */
export function saveState(state: SavedState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
