import { describe, expect, it } from 'vitest'
import { emptyState, parseState } from './storage'

const saved = { ...emptyState(), grades: { CM1601: 'A' }, electives: { '1402': 'CM3602' }, target: 3.5 }

describe('parseState', () => {
  it('round-trips a saved state', () => {
    expect(parseState(JSON.stringify(saved))).toEqual(saved)
  })

  it.each([
    ['not JSON', 'hello'],
    ['empty text', ''],
    ['another kind of file', '{"name":"gpa-cal"}'],
    ['an unknown grade', JSON.stringify({ ...saved, grades: { CM1601: 'A+' } })],
    ['missing points', JSON.stringify({ ...saved, points: { A: 4 } })],
    ['a negative target', JSON.stringify({ ...saved, target: -1 })],
    ['a future version', JSON.stringify({ ...saved, version: 2 })],
  ])('rejects %s', (_, text) => {
    expect(parseState(text)).toBeNull()
  })
})
