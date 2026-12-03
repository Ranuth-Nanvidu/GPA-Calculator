import { describe, expect, it } from 'vitest'
import { countedModules, creditsEarned, finalGrades, gpa, honours, honoursRoutes, type Grades } from './gpa'
import { gradingParts, modules } from './modules'
import { setGrade, setPart, setResit } from './results'
import { DEFAULT_POINTS, emptyState } from './storage'

const counted = countedModules(modules, { '1402': 'CM3602', '2542': 'CM4608' })
const find = (code: string) => modules.find((m) => m.code === code)!

describe('resits', () => {
  const failed = setGrade(emptyState(), 'CM4607', 'E')
  const passed = setResit(failed, 'CM4607', 'B')

  it('replace the grade in the GPA and credits', () => {
    expect(gpa(counted, finalGrades(failed), DEFAULT_POINTS)).toBe(0)
    expect(gpa(counted, finalGrades(passed), DEFAULT_POINTS)).toBe(3)
    expect(creditsEarned(counted, finalGrades(passed))).toBe(15)
  })

  it('fix a failed module without changing the honours class', () => {
    expect(honours(counted, failed.grades, failed.resits)).toMatchObject({ name: null, hasFailedModule: true })
    expect(honours(counted, passed.grades, passed.resits)).toMatchObject({ name: null, hasFailedModule: false })
  })

  it('are removed when the first attempt becomes a pass', () => {
    expect(setGrade(passed, 'CM4607', 'F').resits).toEqual({ CM4607: 'B' })
    expect(setGrade(passed, 'CM4607', 'C').resits).toEqual({})
    expect(setGrade(passed, 'CM4607', null).resits).toEqual({})
  })
})

describe('part grades', () => {
  // Weightings as written in each module's grading rule.
  it.each([
    ['CM1601', 60, 40],
    ['CM1606', 60, 40],
    ['CM1607', 50, 50],
    ['CM2603', 70, 30],
    ['CM4604', 60, 40],
    ['CM4609', 70, 30],
  ])('%s has rows worth %i%% and columns worth %i%%', (code, rows, columns) => {
    expect(gradingParts(find(code))!.map((part) => part.weighting)).toEqual([rows, columns])
  })

  it('covers every module with a grading table', () => {
    expect(modules.filter((m) => m.gradingGrid)).toHaveLength(6)
    expect(gradingParts(find('CM1603'))).toBeNull()
  })

  it('set the module grade once both are known', () => {
    const one = setPart(emptyState(), find('CM4609'), ['A', null])
    expect(one.grades).toEqual({})
    const both = setPart(one, find('CM4609'), ['A', 'E'])
    expect(both.grades).toEqual({ CM4609: 'B' })
    expect(setPart(both, find('CM4609'), ['A', null]).grades).toEqual({})
  })

  it('give way to a module grade chosen directly', () => {
    const both = setPart(emptyState(), find('CM4609'), ['A', 'A'])
    expect(setGrade(both, 'CM4609', 'C')).toMatchObject({ grades: { CM4609: 'C' }, parts: {} })
    const direct = setGrade(emptyState(), 'CM4609', 'C')
    expect(setPart(direct, find('CM4609'), ['A', null]).grades).toEqual({ CM4609: 'C' })
  })
})

describe('honoursRoutes', () => {
  const routes = (name: string, grades: Grades, modules = counted) => {
    const { open, routes } = honoursRoutes(name, modules, grades)
    return { open: open.map((m) => m.code), routes: routes.map((route) => route.join('')) }
  }

  it('lists the lowest grades that reach a class', () => {
    expect(routes('First', {})).toEqual({
      open: ['CM4604', 'CM4607', 'CM4609', 'CM4608'],
      routes: ['AABA', 'BCAC', 'CBAB'],
    })
    expect(routes('2.2', {}).routes).toEqual(['CCDC', 'DDCD'])
  })

  it('agrees with the honours class for every route', () => {
    for (const name of ['First', '2.1', '2.2', 'Third']) {
      const { open, routes } = honoursRoutes(name, counted, {})
      for (const route of routes) {
        const grades = Object.fromEntries(open.map((m, i) => [m.code, route[i]]))
        expect(honours(counted, grades)?.name).toBe(name)
      }
    }
  })

  it('includes an elective that has not been chosen', () => {
    const withoutElective = countedModules(modules, {})
    expect(routes('First', { CM4609: 'A', CM4604: 'B', CM4607: 'A' }, withoutElective)).toEqual({
      open: [null],
      routes: ['C'],
    })
  })

  it('has no route after a fail that rules the class out', () => {
    expect(routes('First', { CM4607: 'E' }).routes).toEqual([])
    expect(routes('2.2', { CM4607: 'E' }).routes.length).toBeGreaterThan(0)
  })
})
