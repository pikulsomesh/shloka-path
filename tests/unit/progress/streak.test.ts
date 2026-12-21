import { describe, expect, test } from 'vitest'
import { addDays } from '../../../app/progress/days'
import { emptyProgress, mergeProgress, type SavedEvent } from '../../../app/progress/format'
import { REST_DAYS, streak } from '../../../app/progress/streak'

const today = '2027-01-05'
let count = 0
const on = (day: string, kind = 'reading'): SavedEvent => ({ id: `e${++count}`, at: Date.parse(day), day, kind, text: 'vsn' })

/** Reads a calendar that ends today: P is practice, a dot is a day without. */
const history = (days: string) =>
  [...days].flatMap((mark, index) => (mark === 'P' ? [on(addDays(today, index - days.length + 1))] : []))
const result = (days: string) => streak(history(days), today)

describe('the streak', () => {
  test('is empty with no practice', () => {
    expect(streak([], today)).toEqual({ days: 0, practisedToday: false, restDaysLeft: 0 })
  })

  test('counts days in a row, across a new year', () => {
    expect(result('PPPPPPPPPP')).toEqual({ days: 10, practisedToday: true, restDaysLeft: 2 })
  })

  test('stays open until today is over', () => {
    expect(result('PPP.')).toEqual({ days: 3, practisedToday: false, restDaysLeft: 2 })
  })

  test('allows two rest days in a week and does not count them', () => {
    expect(REST_DAYS).toBe(2)
    expect(result('PP..PPP').days).toBe(5)
    expect(result('P.PP.PP').days).toBe(5)
    expect(result('PPPPP..PPPPP..PPPPP').days).toBe(15)
  })

  test('ends at a third rest day within seven days', () => {
    expect(result('PPP...P').days).toBe(1)
    expect(result('PPP.P.P.P').days).toBe(3)
  })

  test('allows a third rest day once seven days have passed', () => {
    expect(result('P..PPPPP.P').days).toBe(7)
    expect(result('P..PPPP.P').days).toBe(5)
  })

  test('is lost after three days without practice', () => {
    expect(result('PPP..')).toEqual({ days: 3, practisedToday: false, restDaysLeft: 1 })
    expect(result('PPP...')).toEqual({ days: 3, practisedToday: false, restDaysLeft: 0 })
    expect(result('PPP....')).toEqual({ days: 0, practisedToday: false, restDaysLeft: 0 })
  })
})

describe('rest days left', () => {
  test('counts recent rest days against the week', () => {
    expect(result('PP.P').restDaysLeft).toBe(1)
    expect(result('P.P.P').restDaysLeft).toBe(0)
    expect(result('P.PPPPPP').restDaysLeft).toBe(2)
  })

  test('taking them all keeps the streak, and one more shortens it', () => {
    for (const days of ['PPPP', 'PP.P', 'P.P.P', 'P..PPPP', 'PPP.', 'PP.P.']) {
      const events = history(days)
      const now = streak(events, today)
      const firstOpen = now.practisedToday ? addDays(today, 1) : today
      const after = addDays(firstOpen, now.restDaysLeft)
      expect(streak(events, after).days, days).toBe(now.days)
      expect(streak(events, addDays(after, 1)).days, days).toBeLessThan(now.days)
    }
  })
})

describe('which events count', () => {
  test('steps, reviews and readings, each day once', () => {
    const events: SavedEvent[] = [
      { id: 's', at: 1, day: addDays(today, -2), kind: 'step', verse: 'v', step: 'hear' },
      { id: 'r', at: 2, day: addDays(today, -1), kind: 'review', word: 'v/0/0', rating: 'missed' },
      on(today), on(today),
    ]
    expect(streak(events, today).days).toBe(3)
  })

  test('not events from a newer app', () => {
    expect(streak([on(today, 'quiz')], today).days).toBe(0)
  })

  test('practice dated tomorrow after travel, but nothing later', () => {
    const near = [...history('PP'), on(addDays(today, 1))]
    expect(streak(near, today).days).toBe(3)
    expect(streak([...near, on(addDays(today, 2))], today)).toEqual(streak(near, today))
  })
})

test('is the same for combined histories in any order', () => {
  const phone = { ...emptyProgress(), events: history('P.P.P..') }
  const laptop = { ...emptyProgress(), events: history('PP..P.P') }
  const both = mergeProgress(phone, laptop).events
  expect(streak(both, today).days).toBe(5)
  expect(streak([...both].reverse(), today)).toEqual(streak(both, today))
  expect(streak([...both, ...both], today)).toEqual(streak(both, today))
})
