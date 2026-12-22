import { describe, expect, test } from 'vitest'
import { addDays } from '../../../app/progress/days'
import { emptyProgress, mergeProgress, type Rating, type SavedEvent } from '../../../app/progress/format'
import { dueJoins, dueVerses, dueWords, intervals, joinStates, reviewStates, verseStates } from '../../../app/progress/schedule'

const start = '2026-12-01'
const word = 'vsn-names-1/0/1'
let count = 0
const base = (offset: number) => ({
  id: `e${String(++count).padStart(4, '0')}`, at: Date.parse(`${addDays(start, offset)}T12:00:00Z`), day: addDays(start, offset),
})
/** Marks words as difficult, the given number of days after the start. */
const mark = (offset: number, ...words: string[]): SavedEvent => ({
  ...base(offset), kind: 'step', verse: 'vsn-names-1', step: 'line', rating: 'missed', words,
})
const review = (offset: number, rating: Rating, key = word): SavedEvent => ({ ...base(offset), kind: 'review', word: key, rating })
const state = (...events: SavedEvent[]) => reviewStates(events).get(word)
const at = (stage: number, offset: number) => ({ stage, due: addDays(start, offset) })

describe('when a word comes back', () => {
  test('a difficult word is due the next day', () => {
    expect(state(mark(0, word))).toEqual(at(0, 1))
  })

  test('easy reviews space out by 1, 3, 7, 14 and 30 days, then stop', () => {
    expect(intervals).toEqual([1, 3, 7, 14, 30])
    const events = [mark(0, word)]
    let day = 0
    intervals.forEach((wait, stage) => {
      day += wait
      expect(state(...events)).toEqual(at(stage, day))
      events.push(review(day, 'easy'))
    })
    expect(state(...events)).toEqual({ stage: 5, due: null })
    expect(dueWords(events, '2030-01-01')).toEqual([])
  })

  test('a late review counts from the day it was done', () => {
    expect(state(mark(0, word), review(10, 'easy'))).toEqual(at(1, 13))
  })

  test('a shaky review repeats the same wait', () => {
    expect(state(mark(0, word), review(1, 'easy'), review(4, 'shaky'))).toEqual(at(1, 7))
  })

  test('a missed review starts again, even before the due day', () => {
    expect(state(mark(0, word), review(1, 'easy'), review(4, 'missed'))).toEqual(at(0, 5))
    expect(state(mark(0, word), review(1, 'easy'), review(2, 'missed'))).toEqual(at(0, 3))
  })

  test('an early easy or shaky review changes nothing', () => {
    for (const rating of ['easy', 'shaky'] as const) {
      expect(state(mark(0, word), review(1, 'easy'), review(2, rating))).toEqual(at(1, 4))
    }
  })

  test('marking the word again starts again, even after it was finished', () => {
    expect(state(mark(0, word), review(1, 'easy'), mark(2, word))).toEqual(at(0, 3))
    const done = [mark(0, word), ...[1, 4, 11, 25, 55].map((day) => review(day, 'easy'))]
    expect(state(...done)).toEqual({ stage: 5, due: null })
    expect(state(...done, review(60, 'easy'))).toEqual({ stage: 5, due: null })
    expect(state(...done, mark(60, word))).toEqual(at(0, 61))
    expect(state(...done, review(60, 'missed'))).toEqual(at(0, 61))
  })
})

describe('what is ignored', () => {
  test('reviews of words never marked, steps without words, readings and newer events', () => {
    const events: SavedEvent[] = [
      review(0, 'missed'),
      { ...base(0), kind: 'step', verse: 'vsn-names-1', step: 'hear' },
      { ...base(0), kind: 'reading', text: 'vsn' },
      { ...base(0), kind: 'quiz', words: [word], word, rating: 'missed' },
    ]
    expect(reviewStates(events).size).toBe(0)
  })
})

describe('combined histories', () => {
  test('the order of the list does not matter and the list is left alone', () => {
    const events = [mark(0, word), review(1, 'easy'), review(4, 'missed'), review(5, 'easy')]
    const shuffled = [events[2]!, events[0]!, events[3]!, events[1]!]
    const copy = [...shuffled]
    expect(state(...shuffled)).toEqual(state(...events))
    expect(shuffled).toEqual(copy)
  })

  test('events at the same moment are replayed by id', () => {
    const marked = { ...mark(1, word), id: 'a' }
    const reviewed = { ...review(1, 'missed'), id: 'b' }
    const again = { ...mark(1, word), id: 'c' }
    expect(state(again, reviewed, marked)).toEqual(state(marked, reviewed, again))
  })

  test('the same review done offline on two devices counts once', () => {
    const marked = mark(0, word)
    const phone = { ...emptyProgress(), events: [marked, review(1, 'easy')] }
    const laptop = { ...emptyProgress(), events: [marked, review(1, 'easy')] }
    const both = mergeProgress(phone, laptop).events
    expect(both).toHaveLength(3)
    expect(state(...both)).toEqual(at(1, 4))
    expect(state(...both, ...both)).toEqual(at(1, 4))
  })

  test('a day that goes backwards after travel is handled', () => {
    const marked = { ...mark(1, word), at: 1 }
    const earlier = { ...review(0, 'easy'), at: 2 }
    expect(state(marked, earlier)).toEqual(at(0, 2))
  })
})

test('due words come longest overdue first, then by key, and not before their day', () => {
  const events = [mark(2, 'v/0/2', 'v/0/1'), mark(0, 'v/9/9'), mark(5, 'v/0/0')]
  expect(dueWords(events, addDays(start, 0))).toEqual([])
  expect(dueWords(events, addDays(start, 1))).toEqual(['v/9/9'])
  expect(dueWords(events, addDays(start, 5))).toEqual(['v/9/9', 'v/0/1', 'v/0/2'])
})

describe('when a verse comes back to be recited again', () => {
  const recite = (offset: number, rating: Rating, verse = 'v1'): SavedEvent => ({ ...base(offset), kind: 'step', verse, step: 'memory', rating })
  const verse = (...events: SavedEvent[]) => verseStates(events).get('v1')

  test('it is due the day after it is first recited, easy or shaky', () => {
    expect(verse(recite(0, 'easy'))).toEqual(at(0, 1))
    expect(verse(recite(0, 'shaky'))).toEqual(at(0, 1))
  })

  test('easy spaces it out until all five reviews are done', () => {
    const events = [recite(0, 'easy')]
    let day = 0
    for (const wait of intervals) events.push(recite((day += wait), 'easy'))
    expect(verse(...events.slice(0, -1))).toEqual(at(4, 55))
    expect(verse(...events)).toEqual({ stage: 5, due: null })
  })

  test('shaky repeats the wait, and missed starts again', () => {
    const events = [recite(0, 'easy'), recite(1, 'easy')]
    expect(verse(...events, recite(4, 'shaky'))).toEqual(at(1, 7))
    expect(verse(...events, recite(2, 'missed'))).toEqual(at(0, 3))
  })

  test('an early try changes nothing unless it is missed', () => {
    expect(verse(recite(0, 'easy'), recite(0, 'easy'))).toEqual(at(0, 1))
  })

  test('a verse that has only been missed, or not recited, is not due', () => {
    expect(verse(recite(0, 'missed'))).toBeUndefined()
    expect(verse({ ...base(0), kind: 'step', verse: 'v1', step: 'line', rating: 'easy' })).toBeUndefined()
  })

  test('the longest overdue comes first, and words are listed apart', () => {
    const events = [recite(1, 'easy', 'v2'), recite(0, 'easy', 'v3'), recite(5, 'easy', 'v4'), mark(0, word)]
    expect(dueVerses(events, addDays(start, 4))).toEqual(['v3', 'v2'])
    expect(dueWords(events, addDays(start, 4))).toEqual([word])
  })
})

describe('when a join between two verses comes back', () => {
  const join = (offset: number, rating: Rating, after = 'v1'): SavedEvent => ({ ...base(offset), kind: 'join', after, rating })
  const joinState = (...events: SavedEvent[]) => joinStates(events).get('v1')

  test('a weak one the next day, and one that was easy at once after 3 days', () => {
    expect(joinState(join(0, 'missed'))).toEqual(at(0, 1))
    expect(joinState(join(0, 'shaky'))).toEqual(at(0, 1))
    expect(joinState(join(0, 'easy'))).toEqual(at(1, 3))
  })

  test('getting it right on the same day does not take a missed one off the list', () => {
    expect(joinState(join(0, 'missed'), join(0, 'easy'))).toEqual(at(0, 1))
  })

  test('it moves on when it is easy, starts again when it is missed, and ends after the last wait', () => {
    expect(joinState(join(0, 'easy'), join(3, 'easy'))).toEqual(at(2, 10))
    expect(joinState(join(0, 'easy'), join(3, 'missed'))).toEqual(at(0, 4))
    expect(joinState(join(0, 'easy'), join(3, 'easy'), join(10, 'easy'), join(24, 'easy'), join(54, 'easy'))).toEqual({ stage: 5, due: null })
  })

  test('the longest overdue comes first, and verses and words are not touched', () => {
    const events = [join(1, 'missed', 'v2'), join(0, 'missed', 'v3'), join(3, 'easy', 'v4')]
    expect(dueJoins(events, addDays(start, 2))).toEqual(['v3', 'v2'])
    expect(dueVerses(events, addDays(start, 9))).toEqual([])
    expect(dueWords(events, addDays(start, 9))).toEqual([])
  })
})
