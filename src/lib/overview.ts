import { countedModules, creditsEarned, finalGrades, gpa, honours } from './gpa'
import { modules } from './modules'
import type { SavedState } from './storage'

/** The headline results, worked out from what's saved. */
export function overview({ grades, resits, electives, points }: SavedState) {
  const counted = countedModules(modules, electives)
  const final = finalGrades({ grades, resits })
  return {
    counted,
    grades: final,
    earned: creditsEarned(counted, final),
    gpa: gpa(counted, final, points),
    honours: honours(counted, grades, resits),
  }
}

export const formatGpa = (value: number | null) => (value === null ? '–' : value.toFixed(2))
