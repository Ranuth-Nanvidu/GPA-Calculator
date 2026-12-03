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

export const modules: Module[] = data.modules
export const { courseUrl, fetchedOn } = data
export const stages = [1, 2, 3, 4]
