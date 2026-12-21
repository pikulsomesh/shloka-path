import { describe, expect, test } from 'vitest'
import { addDays, dayOf } from '../../../app/progress/days'
import {
  emptyProgress,
  FormatError,
  importProgress,
  mergeProgress,
  parseProgress,
  type SavedEvent,
  type SavedProgress,
} from '../../../app/progress/format'

const heard: SavedEvent = { id: 'a', at: 10, day: '2026-12-21', kind: 'step', verse: 'vsn-names-1', step: 'hear' }
const line: SavedEvent = {
  id: 'b', at: 20, day: '2026-12-21', kind: 'step', verse: 'vsn-names-1', step: 'line', rating: 'shaky', words: ['vsn-names-1/0/1'],
}
const review: SavedEvent = { id: 'c', at: 20, day: '2026-12-22', kind: 'review', word: 'vsn-names-1/0/1', rating: 'easy' }
const reading: SavedEvent = { id: 'd', at: 30, day: '2026-12-23', kind: 'reading', text: 'vsn' }
const future: SavedEvent = { id: 'e', at: 40, day: '2026-12-24', kind: 'quiz', score: 3 }

const saved = (events: SavedEvent[], settings: SavedProgress['settings'] = {}): SavedProgress => ({
  ...emptyProgress(), events, settings,
})

describe('combining two histories', () => {
  const phone = saved([line, heard, future], { theme: { value: 'dark', at: 5 }, spelling: { value: 'plain', at: 9 } })
  const laptop = saved([reading, heard, review], { theme: { value: 'light', at: 7 }, voice: { value: null, at: 1 } })

  test('keeps every event once, in order, and the latest settings', () => {
    const both = mergeProgress(phone, laptop)
    expect(both.events).toEqual([heard, line, review, reading, future])
    expect(both.settings).toEqual({
      spelling: { value: 'plain', at: 9 }, theme: { value: 'light', at: 7 }, voice: { value: null, at: 1 },
    })
  })

  test('gives the same result in any order and any number of times', () => {
    const both = mergeProgress(phone, laptop)
    expect(JSON.stringify(mergeProgress(laptop, phone))).toBe(JSON.stringify(both))
    expect(mergeProgress(both, phone)).toEqual(both)
    expect(mergeProgress(both, both)).toEqual(both)
    const third = saved([{ ...review, id: 'f' }])
    expect(mergeProgress(mergeProgress(third, phone), laptop)).toEqual(mergeProgress(third, both))
  })

  test('settles settings changed at the same moment the same way round', () => {
    const a = saved([], { theme: { value: 'dark', at: 5 } })
    const b = saved([], { theme: { value: 'light', at: 5 } })
    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a))
  })
})

describe('deleting saved data', () => {
  const settings = { theme: { value: 'dark', at: 5 } }
  const cleared: SavedProgress = { ...emptyProgress(), clearedAt: 25 }

  test('is not undone by another device', () => {
    const other = saved([heard, line, reading], settings)
    for (const both of [mergeProgress(cleared, other), mergeProgress(other, cleared)]) {
      expect(both).toEqual({ ...cleared, events: [reading] })
    }
  })

  test('can be undone from a file, on every device', () => {
    const file = saved([heard, reading], settings)
    const back = importProgress(cleared, file)
    expect(back.events).toEqual([{ ...heard, restored: 26 }, reading])
    expect(back.settings).toEqual({ theme: { value: 'dark', at: 26 } })
    expect(mergeProgress(file, back)).toEqual(back)
    expect(mergeProgress(cleared, back)).toEqual(back)
    expect(importProgress(back, file)).toEqual(back)
  })

  test('importing never deletes', () => {
    expect(importProgress(saved([heard]), cleared)).toEqual(saved([heard]))
  })
})

describe('reading saved data', () => {
  test('survives a trip through a file, including events from a newer app', () => {
    const all = saved([heard, line, review, reading, future], { theme: { value: 'dark', at: 5 } })
    expect(parseProgress(JSON.parse(JSON.stringify(all)))).toEqual(all)
  })

  test.each<[string, unknown]>([
    ['nothing', null],
    ['a list', []],
    ['another format', { format: 'other', version: 1, events: [], settings: {} }],
    ['a newer format', { ...emptyProgress(), version: 2 }],
    ['no deletion time', { ...emptyProgress(), clearedAt: undefined }],
    ['no events', { ...emptyProgress(), events: undefined }],
    ['an event with no id', saved([{ ...heard, id: '' }])],
    ['a day that does not exist', saved([{ ...heard, day: '2026-02-30' }])],
    ['a time that is not a number', { ...emptyProgress(), events: [{ ...heard, at: '10' }] }],
    ['an unknown step', { ...emptyProgress(), events: [{ ...line, step: 'sing' }] }],
    ['a spoken step with no rating', { ...emptyProgress(), events: [{ ...line, rating: undefined }] }],
    ['an unknown rating', { ...emptyProgress(), events: [{ ...review, rating: 'good' }] }],
    ['a setting with no time', { ...emptyProgress(), settings: { theme: { value: 'dark' } } }],
  ])('refuses %s', (_, data) => {
    expect(() => parseProgress(data)).toThrow(FormatError)
  })
})

test('days follow the local calendar and cross months, years and clock changes', () => {
  expect(dayOf(new Date(2026, 11, 21, 23, 59))).toBe('2026-12-21')
  expect(dayOf(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
  expect(addDays('2026-11-02', -1)).toBe('2026-11-01')
})
