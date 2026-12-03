import data from '../data/modules.json'

export interface Module {
  code: string
  title: string
  stage: number
  semester: number
  electiveGroup: string | null
  credits: number
  countsTowardsAward: boolean
  level: string
  aim: string
  outcomes: string[]
  requisites: string
  content: string
  assessments: { category: string; type: string; weighting: number; outcomes: string; description: string }[]
  gradingRule: string
  gradingGrid: { columns: string; rows: string; results: string[][] } | null
  workload: { type: string; hours: number }[]
  reading: { text: string; url: string | null }[]
  url: string
}

/** The assessments behind the rows and columns of a module's grading table. */
export function gradingParts({ gradingGrid, assessments }: Module) {
  if (!gradingGrid) return null
  // Two pieces of coursework share a category. RGU puts the one with more weight on the rows.
  const rows =
    assessments.find((a) => a.category === gradingGrid.rows) ??
    assessments.reduce((most, a) => (a.weighting > most.weighting ? a : most))
  return [rows, assessments.find((a) => a !== rows)!] as const
}

export const modules: Module[] = data.modules
export const { courseUrl, fetchedOn } = data
export const stages = [1, 2, 3, 4]
