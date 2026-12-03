import { describe, expect, it } from 'vitest'
import { emptyState, parseState } from './storage'

const saved = { ...emptyState(), grades: { CM1601: 'A' }, electives: { '1402': 'CM3602' }, target: 3.5 }
const deadline = { id: 'x1', code: 'CM1601', title: 'Report', date: '2026-12-31' }

describe('parseState', () => {
  it('round-trips a saved state', () => {
    const full = { ...saved, resits: { CM1603: 'C' }, parts: { CM1601: ['A', null] }, current: ['CM1601'], deadlines: [deadline] }
    expect(parseState(JSON.stringify(full))).toEqual(full)
  })

  it('loads a save from before resits, parts, current modules and deadlines', () => {
    const { resits, parts, current, deadlines, ...old } = saved
    expect(parseState(JSON.stringify(old))).toEqual(saved)
  })

  it.each([
    ['not JSON', 'hello'],
    ['empty text', ''],
    ['another kind of file', '{"name":"gpa-cal"}'],
    ['an unknown grade', JSON.stringify({ ...saved, grades: { CM1601: 'A+' } })],
    ['missing points', JSON.stringify({ ...saved, points: { A: 4 } })],
    ['a negative target', JSON.stringify({ ...saved, target: -1 })],
    ['a future version', JSON.stringify({ ...saved, version: 2 })],
    ['an unknown resit grade', JSON.stringify({ ...saved, resits: { CM1601: 'Z' } })],
    ['a part with one grade', JSON.stringify({ ...saved, parts: { CM1601: ['A'] } })],
    ['a current module that is not a code', JSON.stringify({ ...saved, current: [1] })],
    ['an impossible deadline', JSON.stringify({ ...saved, deadlines: [{ ...deadline, date: '2026-13-45' }] })],
  ])('rejects %s', (_, text) => {
    expect(parseState(text)).toBeNull()
  })
})
