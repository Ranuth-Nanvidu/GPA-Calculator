import { describe, expect, it } from 'vitest'
import { columnsFor, letterAt, scaleFor, ticksFor } from './chart'
import { countedModules, STAGE_CREDITS, type Electives } from './gpa'
import { modules, stages } from './modules'
import { DEFAULT_POINTS } from './storage'

describe('columnsFor', () => {
  it('fills every year to 120 credits, with or without electives', () => {
    const choices: Electives[] = [{}, { '1402': 'CM3602', '2542': 'CM4610' }]
    for (const electives of choices) {
      const counted = countedModules(modules, electives)
      for (const stage of stages) {
        const total = columnsFor(stage, counted).reduce((sum, { credits }) => sum + credits, 0)
        expect(total).toBe(STAGE_CREDITS)
      }
    }
  })

  it('leaves a blank column for an elective that has not been chosen', () => {
    const columns = columnsFor(3, countedModules(modules, {}))
    expect(columns.at(-1)).toEqual({ module: null, credits: 15 })
  })
})

describe('scaleFor', () => {
  it('rules one row for each grade point', () => {
    expect(scaleFor(DEFAULT_POINTS)).toEqual({ top: 4, rows: 4 })
    expect(scaleFor({ ...DEFAULT_POINTS, A: 4.3 })).toEqual({ top: 5, rows: 5 })
  })

  it('copes with large and empty scales', () => {
    expect(scaleFor({ ...DEFAULT_POINTS, A: 100 })).toEqual({ top: 100, rows: 4 })
    expect(scaleFor({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, NS: 0 })).toEqual({ top: 1, rows: 1 })
  })
})

describe('letterAt', () => {
  it('moves a letter under the line when the line would cover it', () => {
    expect(letterAt(75, 69)).toBe(69)
    expect(letterAt(100, 94)).toBe(94)
  })

  it('leaves a letter at the top of its block otherwise', () => {
    expect(letterAt(100, null)).toBe(100)
    expect(letterAt(100, 69)).toBe(100)
    expect(letterAt(100, 80)).toBe(100)
    expect(letterAt(50, 69)).toBe(50)
    expect(letterAt(25, 12)).toBe(25)
  })
})

describe('ticksFor', () => {
  it('labels each level once', () => {
    expect(ticksFor(DEFAULT_POINTS)).toEqual(['A', 'B', 'C', 'D', 'E'])
  })

  it('leaves out labels that would overlap', () => {
    expect(ticksFor({ ...DEFAULT_POINTS, A: 100 })).toEqual(['A', 'B'])
  })
})
