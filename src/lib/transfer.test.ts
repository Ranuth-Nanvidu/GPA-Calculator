import { describe, expect, it } from 'vitest'
import { daysUntil, toCalendar } from './calendar'
import { emptyState, type Deadline, type SavedState } from './storage'
import { isTransfer, readTransfer, transferLink } from './transfer'

const deadline: Deadline = { id: 'x1', code: 'CM1602', title: 'Report, part 1 – “final”', date: '2026-12-31' }
const state: SavedState = {
  ...emptyState(),
  grades: { CM1601: 'A', CM1603: 'E' },
  resits: { CM1603: 'C' },
  parts: { CM1601: ['A', 'B'] },
  current: ['CM1602'],
  deadlines: [deadline],
}

describe('transfer link', () => {
  it('carries everything saved, after the #', async () => {
    const link = new URL(await transferLink(state, 'https://example.com/#old'))
    expect(link.href.split('#')[0]).toBe('https://example.com/')
    expect(isTransfer(link.hash)).toBe(true)
    expect(await readTransfer(link.hash)).toEqual(state)
  })

  it('rejects a link that was cut short', async () => {
    const { hash } = new URL(await transferLink(state, 'https://example.com/'))
    expect(await readTransfer(hash.slice(0, -20))).toBeNull()
    expect(await readTransfer('#grades=')).toBeNull()
  })
})

describe('deadlines', () => {
  it('counts whole days whatever the time of day', () => {
    expect(daysUntil('2026-12-04', new Date(2026, 11, 3, 23, 59))).toBe(1)
    expect(daysUntil('2026-12-03', new Date(2026, 11, 3, 0, 1))).toBe(0)
    expect(daysUntil('2026-12-01', new Date(2026, 11, 3, 12))).toBe(-2)
  })

  it('exports all-day events with escaped text and short lines', () => {
    const file = toCalendar([deadline], new Date('2026-12-03T10:20:30Z'))
    const lines = file.split('\r\n')
    expect(lines).toContain('DTSTAMP:20261203T102030Z')
    expect(lines).toContain('DTSTART;VALUE=DATE:20261231')
    expect(lines).toContain('DTEND;VALUE=DATE:20270101')
    expect(lines.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true)
    expect(file.replaceAll('\r\n ', '')).toContain(
      'SUMMARY:Report\\, part 1 – “final”: Data Structures and Algorithms for Artificial Intelligence\r\n',
    )
  })
})
