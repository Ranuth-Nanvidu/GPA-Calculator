import { GRADES, STAGE_CREDITS, type Grade, type Points } from './gpa'
import type { Module } from './modules'

export interface Column {
  /** Null for an elective that hasn't been chosen yet. */
  module: Module | null
  credits: number
}

/** A year's modules from left to right, with a blank column for any credits that have no module yet. */
export function columnsFor(stage: number, counted: Module[]): Column[] {
  const columns: Column[] = counted.filter((m) => m.stage === stage).map((module) => ({ module, credits: module.credits }))
  const missing = STAGE_CREDITS - columns.reduce((sum, { credits }) => sum + credits, 0)
  return missing > 0 ? [...columns, { module: null, credits: missing }] : columns
}

/** The top of the paper in grade points, and the number of rows it's ruled into. */
export function scaleFor(points: Points) {
  const highest = Math.max(...Object.values(points))
  if (highest <= 0) return { top: 1, rows: 1 }
  // Scales like 0 to 4.3 get a row for each point. Scales like 0 to 100 are ruled into quarters.
  const rows = highest <= 6 ? Math.ceil(highest) : 4
  return { top: highest <= 6 ? rows : highest, rows }
}

/** Blocks under this percentage of the paper's height have no room for a letter, so it goes above them. */
export const SHORT = 16

/** Labels for the scale, highest first. Grades too close to the one above, such as E, F and NS, don't get one. */
export function ticksFor(points: Points) {
  const { top } = scaleFor(points)
  const ticks: Grade[] = []
  for (const grade of [...GRADES].sort((a, b) => points[b] - points[a])) {
    const last = ticks.at(-1)
    if (!last || points[last] - points[grade] >= top * 0.1) ticks.push(grade)
  }
  return ticks
}

/**
 * Where a grade's letter goes, as a percentage of the paper's height. It's normally at the top of its block, but the
 * GPA's line would hide it there if it's just below the top, so the letter moves under the line.
 */
export const letterAt = (block: number, level: number | null) =>
  level !== null && level > 18 && block >= level && block - level < 18 ? level : block

export const describe = (module: Module, grade: Grade | undefined) =>
  `${module.code} ${module.title}, ${module.credits} credits, ${grade ? `grade ${grade}` : 'not graded'}`
