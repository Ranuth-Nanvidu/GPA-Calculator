import { GRADES, isPass, type Electives, type Grade, type Grades } from './gpa'
import type { Module } from './modules'

/** Grades for the two parts of a module, in the order of its grading table: row, then column. */
export type Part = [row: Grade | null, column: Grade | null]

/** Everything that decides the GPA, and that what-if mode can change. */
export interface Results {
  /** First attempts. */
  grades: Grades
  /** The latest resit of each module that was failed at first. */
  resits: Grades
  parts: Record<string, Part>
  electives: Electives
}

function change<T>(record: Record<string, T>, key: string, value: NoInfer<T> | null): Record<string, T> {
  const { [key]: _, ...others } = record
  return value === null ? others : { ...others, [key]: value }
}

/** A module grade chosen directly replaces any part grades. */
export function setGrade(results: Results, code: string, grade: Grade | null): Results {
  return {
    ...results,
    grades: change(results.grades, code, grade),
    resits: grade && !isPass(grade) ? results.resits : change(results.resits, code, null),
    parts: change(results.parts, code, null),
  }
}

export const setResit = (results: Results, code: string, grade: Grade | null): Results => ({
  ...results,
  resits: change(results.resits, code, grade),
})

/** The module grade from RGU's table, once both parts have a grade. */
export function gradeFromParts({ gradingGrid }: Pick<Module, 'gradingGrid'>, [row, column]: Part): Grade | null {
  if (!gradingGrid || !row || !column) return null
  return gradingGrid.results[GRADES.indexOf(row)][GRADES.indexOf(column)] as Grade
}

export function setPart(results: Results, module: Module, part: Part): Results {
  const { code } = module
  const before = gradeFromParts(module, results.parts[code] ?? [null, null])
  const after = gradeFromParts(module, part)
  // One part alone says nothing about the module grade, so leave a grade chosen directly.
  const graded = before || after ? setGrade(results, code, after) : results
  return { ...graded, parts: change(graded.parts, code, part.some(Boolean) ? part : null) }
}
