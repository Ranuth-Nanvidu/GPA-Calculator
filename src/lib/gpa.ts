import type { Module } from './modules'

export const GRADES = ['A', 'B', 'C', 'D', 'E', 'F', 'NS'] as const
export type Grade = (typeof GRADES)[number]
export type Grades = Record<string, Grade>
export type Points = Record<Grade, number>
export type Electives = Record<string, string>

export const DEGREE_CREDITS = 480
export const STAGE_CREDITS = 120
export const HONOURS_STAGE = 4

type CreditModule = Pick<Module, 'code' | 'credits' | 'stage' | 'electiveGroup' | 'countsTowardsAward'>

const sumCredits = (modules: CreditModule[]) => modules.reduce((sum, m) => sum + m.credits, 0)
const atLeast = (grade: Grade, minimum: Grade) => GRADES.indexOf(grade) <= GRADES.indexOf(minimum)

/** Modules that count towards the degree: core modules plus the chosen electives. */
export function countedModules<T extends CreditModule>(modules: T[], electives: Electives): T[] {
  return modules.filter(
    (m) => m.countsTowardsAward && (!m.electiveGroup || electives[m.electiveGroup] === m.code),
  )
}

export function creditsGraded(counted: CreditModule[], grades: Grades): number {
  return sumCredits(counted.filter((m) => grades[m.code]))
}

export function creditsEarned(counted: CreditModule[], grades: Grades): number {
  return creditsAtLeast(counted, grades, 'D')
}

function creditsAtLeast(counted: CreditModule[], grades: Grades, minimum: Grade): number {
  return sumCredits(counted.filter((m) => grades[m.code] && atLeast(grades[m.code], minimum)))
}

function weightedPoints(counted: CreditModule[], grades: Grades, points: Points): number {
  return counted.reduce((sum, m) => (grades[m.code] ? sum + points[grades[m.code]] * m.credits : sum), 0)
}

/** Credit-weighted average of the modules graded so far, or null if there are none. */
export function gpa(counted: CreditModule[], grades: Grades, points: Points): number | null {
  const credits = creditsGraded(counted, grades)
  return credits ? weightedPoints(counted, grades, points) / credits : null
}

export type TargetResult =
  | { kind: 'needed'; average: number; credits: number }
  | { kind: 'secured' }
  | { kind: 'out-of-reach'; best: number }
  | { kind: 'finished' }

/** The average needed across the remaining credits to finish on the target GPA. */
export function targetAverage(
  counted: CreditModule[],
  grades: Grades,
  points: Points,
  target: number,
): TargetResult {
  const credits = DEGREE_CREDITS - creditsGraded(counted, grades)
  if (credits <= 0) return { kind: 'finished' }
  const earned = weightedPoints(counted, grades, points)
  const highest = Math.max(...Object.values(points))
  const average = (target * DEGREE_CREDITS - earned) / credits
  if (average > highest) return { kind: 'out-of-reach', best: (earned + highest * credits) / DEGREE_CREDITS }
  if (average <= Math.min(...Object.values(points))) return { kind: 'secured' }
  return { kind: 'needed', average, credits }
}

// RGU Regulation A4, paragraph 6.2.4: the lowest grade allowed at each share of credits.
const HONOURS_CLASSES: { name: string; criteria: [share: number, minimum: Grade][] }[] = [
  { name: 'First', criteria: [[0.5, 'A'], [0.75, 'B'], [1, 'C']] },
  { name: '2.1', criteria: [[0.5, 'B'], [0.75, 'C'], [1, 'D']] },
  { name: '2.2', criteria: [[0.5, 'C'], [0.75, 'D']] },
  { name: 'Third', criteria: [[0.5, 'D']] },
]

export interface Honours {
  /** Null when the grades so far are below a Third. */
  name: string | null
  gradedCredits: number
  hasFailedModule: boolean
}

/** Honours class from the Year 4 grades so far, or null if there are none. */
export function honours(counted: CreditModule[], grades: Grades): Honours | null {
  const finalYear = counted.filter((m) => m.stage === HONOURS_STAGE)
  const gradedCredits = creditsGraded(finalYear, grades)
  if (!gradedCredits) return null
  const match = HONOURS_CLASSES.find(({ criteria }) =>
    criteria.every(([share, minimum]) => creditsAtLeast(finalYear, grades, minimum) >= share * gradedCredits),
  )
  return {
    name: match?.name ?? null,
    gradedCredits,
    hasFailedModule: creditsEarned(finalYear, grades) < gradedCredits,
  }
}
