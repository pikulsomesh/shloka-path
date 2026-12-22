import { describe, expect, test } from 'vitest'
import { addDays } from '../../../app/progress/days'
import type { SavedEvent, Step } from '../../../app/progress/format'
import { stepsDone } from '../../../app/progress/path'
import { comingBack, known, practiceDays, readingsOf, roundsByItem, weeksUntil } from '../../../app/progress/reached'

const start = '2026-12-01'
let count = 0
const base = (offset: number) => ({ id: `e${String(++count).padStart(4, '0')}`, at: Date.parse(`${addDays(start, offset)}T12:00:00Z`) + count, day: addDays(start, offset) })
const step = (offset: number, verse: string, step: Step, words?: string[]): SavedEvent => ({ ...base(offset), kind: 'step', verse, step, ...(step !== 'hear' && { rating: 'easy' }), ...(words && { words }) })
const reading = (offset: number, text: string): SavedEvent => ({ ...base(offset), kind: 'reading', text })
const japa = (offset: number, item: string): SavedEvent => ({ ...base(offset), kind: 'japa', item, beads: 108 })
const vow = (text: string): SavedEvent => ({ ...base(0), kind: 'vow', text, way: 'parts', count: 2 })
const part = (offset: number, vow: string, to: string): SavedEvent => ({ ...base(offset), kind: 'part', vow, to })
const verses = ['a', 'b', 'c'].map((id) => ({ id }))

test('a verse said from memory is known, and one with only other steps is begun', () => {
  const missed: SavedEvent = { ...base(0), kind: 'step', verse: 'c', step: 'memory', rating: 'missed' }
  const done = stepsDone([step(0, 'a', 'memory'), step(0, 'b', 'hear'), missed, step(0, 'elsewhere', 'memory')])
  expect(known(done, verses)).toEqual({ byHeart: 1, begun: 1 })
})

test('each day counts once, and making a vow is not practice', () => {
  expect(practiceDays([reading(3, 'a'), japa(1, 'x'), japa(3, 'x'), { ...vow('a'), day: addDays(start, 2) }], addDays(start, 5))).toEqual([addDays(start, 1), addDays(start, 3)])
  expect(practiceDays([], start)).toEqual([])
})

test('weeks run from Sunday to Saturday, and the last has today in it', () => {
  // The first of December 2026 is a Tuesday.
  const weeks = weeksUntil(start, 2)
  expect(weeks.map((week) => [week[0], week[6]])).toEqual([['2026-11-22', '2026-11-28'], ['2026-11-29', '2026-12-05']])
  expect(weeksUntil('2026-12-06', 1)[0]![0]).toBe('2026-12-06')
  expect(weeksUntil('2026-12-05', 1)[0]![6]).toBe('2026-12-05')
})

test('readings count for their own text, and a vow of parts once it reaches the last verse', () => {
  const [mine, open, other] = [vow('t'), vow('t'), vow('u')]
  const events = [reading(0, 't'), reading(1, 't'), reading(1, 'u'), mine, open, other,
    part(1, mine.id, 'b'), part(2, mine.id, 'c'), part(2, mine.id, 'c'), part(2, open.id, 'b'), part(3, other.id, 'c')]
  expect(readingsOf(events, { id: 't', verses })).toEqual({ whole: 2, inParts: 1 })
  expect(readingsOf(events, { id: 'none', verses })).toEqual({ whole: 0, inParts: 0 })
})

test('what is repeated most comes first', () => {
  expect(roundsByItem([japa(0, 'x'), japa(0, 'y'), japa(1, 'y')])).toEqual([{ item: 'y', rounds: 2 }, { item: 'x', rounds: 1 }])
})

describe('what comes back', () => {
  const all = { word: () => true, verse: () => true }

  test('is counted for each day, and what is overdue comes back today', () => {
    const events = [step(0, 'a', 'line', ['a/0/0', 'a/0/1']), step(2, 'b', 'memory'), step(4, 'c', 'memory')]
    const today = addDays(start, 4)
    expect(comingBack(events, today, all)).toEqual([
      { day: today, words: 2, verses: 1 },
      { day: addDays(start, 5), words: 0, verses: 1 },
    ])
  })

  test('leaves out what the text no longer has', () => {
    const events = [step(0, 'a', 'memory', ['a/0/0'])]
    expect(comingBack(events, start, { word: () => false, verse: () => false })).toEqual([])
  })
})
