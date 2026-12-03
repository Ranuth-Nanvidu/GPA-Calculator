import { describe, expect, it } from 'vitest'
import { countedModules, creditsEarned, gpa, honours, targetAverage, type Grades } from './gpa'
import { modules } from './modules'
import { DEFAULT_POINTS } from './storage'

const bothElectives = { '1402': 'CM3602', '2542': 'CM4608' }
const counted = countedModules(modules, bothElectives)
const all = (grade: Grades[string]): Grades => Object.fromEntries(modules.map((m) => [m.code, grade]))

describe('countedModules', () => {
  it('adds up to the full degree once electives are chosen', () => {
    expect(counted.reduce((sum, m) => sum + m.credits, 0)).toBe(480)
  })

  it('leaves out English and electives that were not chosen', () => {
    const codes = counted.map((m) => m.code)
    expect(codes).not.toContain('CM1607')
    expect(codes).toContain('CM3602')
    expect(codes).not.toContain('CM3603')
  })
})

describe('gpa', () => {
  it('is null before any grade is entered', () => {
    expect(gpa(counted, {}, DEFAULT_POINTS)).toBeNull()
  })

  it('weights by credits', () => {
    // 30 credits at A and 15 at C: (4 * 30 + 2 * 15) / 45
    expect(gpa(counted, { CM1601: 'A', CM1603: 'C' }, DEFAULT_POINTS)).toBeCloseTo(10 / 3)
  })

  it('counts a failed module as zero points and no credits', () => {
    const grades: Grades = { CM1603: 'A', CM1604: 'E' }
    expect(gpa(counted, grades, DEFAULT_POINTS)).toBe(2)
    expect(creditsEarned(counted, grades)).toBe(15)
  })

  it('ignores the English grade', () => {
    expect(gpa(counted, { CM1607: 'F', CM1603: 'A' }, DEFAULT_POINTS)).toBe(4)
  })

  it('follows the chosen elective when it is switched', () => {
    const grades: Grades = { CM3602: 'A', CM3603: 'D' }
    expect(gpa(counted, grades, DEFAULT_POINTS)).toBe(4)
    expect(gpa(countedModules(modules, { '1402': 'CM3603' }), grades, DEFAULT_POINTS)).toBe(1)
  })
})

describe('targetAverage', () => {
  it('gives the average needed in the remaining credits', () => {
    // Placement (90) at C leaves 390 credits: (3 * 480 - 180) / 390
    const result = targetAverage(counted, { CM3606: 'C' }, DEFAULT_POINTS, 3)
    expect(result).toEqual({ kind: 'needed', average: 1260 / 390, credits: 390 })
  })

  it('reports the best possible GPA when the target is out of reach', () => {
    const result = targetAverage(counted, { CM3606: 'F' }, DEFAULT_POINTS, 4)
    expect(result).toEqual({ kind: 'out-of-reach', best: 3.25 })
  })

  it('recognises a secured target and a finished degree', () => {
    expect(targetAverage(counted, { CM3606: 'A' }, DEFAULT_POINTS, 0.5)).toEqual({ kind: 'secured' })
    expect(targetAverage(counted, all('B'), DEFAULT_POINTS, 3.5)).toEqual({ kind: 'finished' })
  })
})

describe('honours', () => {
  // Year 4: CM4609 (60), CM4604 (30), CM4607 (15), CM4608 (15)
  const classFor = (project: string, trends: string, intelligence: string, language: string) =>
    honours(counted, { CM4609: project, CM4604: trends, CM4607: intelligence, CM4608: language } as Grades)

  it.each([
    ['A', 'B', 'C', 'C', 'First'], // exactly 50% A, 75% B, 100% C
    ['A', 'B', 'C', 'D', '2.1'], // one D rules out a First
    ['A', 'C', 'C', 'C', '2.1'], // only 50% at B or better
    ['B', 'C', 'D', 'D', '2.1'],
    ['B', 'C', 'D', 'E', '2.2'], // one fail rules out a 2.1
    ['C', 'D', 'E', 'E', '2.2'],
    ['D', 'E', 'E', 'E', 'Third'],
    ['E', 'A', 'A', 'E', null],
  ])('%s %s %s %s gives %s', (project, trends, intelligence, language, expected) => {
    expect(classFor(project, trends, intelligence, language)?.name).toBe(expected)
  })

  it('uses Year 4 only and flags failed modules', () => {
    expect(honours(counted, { CM1601: 'A', CM3606: 'A' })).toBeNull()
    expect(classFor('A', 'A', 'A', 'E')?.hasFailedModule).toBe(true)
    expect(classFor('A', 'A', 'A', 'D')?.hasFailedModule).toBe(false)
  })
})
