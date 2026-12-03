import { GRADES, type Electives, type Grade, type Grades, type Points } from './gpa'

export const STORAGE_KEY = 'gpa-cal'

export interface SavedState {
  version: 1
  grades: Grades
  electives: Electives
  points: Points
  target: number | null
}

export const DEFAULT_POINTS: Points = { A: 4, B: 3, C: 2, D: 1, E: 0, F: 0, NS: 0 }

export const emptyState = (): SavedState => ({
  version: 1,
  grades: {},
  electives: {},
  points: { ...DEFAULT_POINTS },
  target: null,
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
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
  const { grades, electives, points, target } = value
  if (!isRecord(grades) || !Object.values(grades).every((g) => GRADES.includes(g as Grade))) return null
  if (!isRecord(electives) || !Object.values(electives).every((code) => typeof code === 'string')) return null
  if (!isRecord(points) || !GRADES.every((grade) => isPoint(points[grade]))) return null
  if (target !== null && !isPoint(target)) return null
  return { version: 1, grades, electives, points, target } as SavedState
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
