import { describe as group, expect, test } from 'vitest'
import { currentVow, describe, divide, standing, type VowVerse } from '../../app/vow/vow'
import { findPart, partAddress, peopleIn, shareOut } from '../../app/vow/family'
import { parseRoute } from '../../app/lib/route'
import { texts } from '../../app/lib/text'
import { addDays } from '../../app/progress/days'
import { emptyProgress, mergeProgress, parseProgress, type SavedEvent, type VowEvent } from '../../app/progress/format'
import { streak } from '../../app/progress/streak'

const start = '2026-12-22'
const book: VowVerse[] = Array.from({ length: 20 }, (_, i) => ({ id: `v${i + 1}`, number: i + 1, lines: [1, 2] }))
let count = 0
const base = (offset: number) => ({ id: `e${String(++count).padStart(4, '0')}`, at: Date.parse(`${addDays(start, offset)}T12:00:00Z`) + count, day: addDays(start, offset) })
const vow = (way: VowEvent['way'], size: number): VowEvent => ({ ...base(0), kind: 'vow', text: 'vsn', way, count: size })
const part = (offset: number, of: VowEvent, to: string): SavedEvent => ({ ...base(offset), kind: 'part', vow: of.id, to })
const reading = (offset: number, text = 'vsn'): SavedEvent => ({ ...base(offset), kind: 'reading', text })
const ids = (verses?: VowVerse[]) => verses?.map(({ id }) => id)

group('dividing a text', () => {
  test('gives even parts that end on the last verse', () => {
    expect(divide(book, 5)).toEqual([3, 7, 11, 15, 19])
    expect(divide(book, 1)).toEqual([19])
    expect(divide(book, 50)).toEqual(book.map((_, i) => i))
    expect(divide([], 3)).toEqual([])
  })

  test('every text can be divided into any number of days, with nothing left out', () => {
    for (const { verses } of texts) {
      for (let parts = 1; parts <= verses.length; parts++) {
        const ends = divide(verses, parts)
        expect(ends).toHaveLength(parts)
        expect(ends.at(-1)).toBe(verses.length - 1)
        expect(ends.every((end, i) => end > (ends[i - 1] ?? -1))).toBe(true)
      }
    }
  })

  test('longer verses count for more', () => {
    const uneven = [4, 4, 1, 1, 1, 1, 1, 1, 1, 1].map((lines, i) => ({ id: `u${i}`, lines: Array(lines).fill(0) }))
    expect(divide(uneven, 2)).toEqual([1, 9])
  })
})

group('keeping a vow of daily parts', () => {
  const mine = vow('parts', 5)

  test('starts with the first part, and ends after as many days as there are parts', () => {
    const now = standing(mine, [mine], book, start)
    expect(now).toMatchObject({ done: 0, total: 5, doneToday: false, lastDay: addDays(start, 4) })
    expect(ids(now.next)).toEqual(['v1', 'v2', 'v3', 'v4'])
  })

  test('a missed day moves the last day, and nothing is skipped', () => {
    const events = [mine, part(0, mine, 'v4')]
    expect(standing(mine, events, book, start)).toMatchObject({ done: 1, doneToday: true, lastDay: addDays(start, 4) })
    expect(standing(mine, events, book, addDays(start, 1))).toMatchObject({ doneToday: false, lastDay: addDays(start, 4) })
    const late = standing(mine, events, book, addDays(start, 3))
    expect(late.lastDay).toBe(addDays(start, 6))
    expect(ids(late.next)).toEqual(['v5', 'v6', 'v7', 'v8'])
  })

  test('is complete after the last verse', () => {
    const events = [mine, ...['v4', 'v8', 'v12', 'v16', 'v20'].map((to, day) => part(day + 2, mine, to))]
    expect(standing(mine, events, book, addDays(start, 30))).toEqual({ done: 5, total: 5, doneToday: false, lastDay: addDays(start, 6) })
  })

  test('the same part read on two devices counts once', () => {
    const phone = { ...emptyProgress(), events: [mine, part(0, mine, 'v4')] }
    const laptop = { ...emptyProgress(), events: [mine, part(0, mine, 'v4'), part(1, mine, 'v8')] }
    const both = mergeProgress(phone, laptop)
    expect(both).toEqual(mergeProgress(laptop, phone))
    expect(standing(mine, both.events, book, addDays(start, 1))).toMatchObject({ done: 2, doneToday: true })
  })

  test('carries on from the same verse if the text grows', () => {
    const longer = [...book, { id: 'v21', lines: [1, 2] }, { id: 'v22', lines: [1, 2] }]
    expect(ids(standing(mine, [mine, part(0, mine, 'v4')], longer, start).next)?.[0]).toBe('v5')
  })

  test('parts of another vow do not count', () => {
    expect(standing(mine, [mine, part(0, vow('parts', 5), 'v4')], book, start).done).toBe(0)
  })
})

test('a vow of readings counts full readings of its text made since', () => {
  const before = reading(-1)
  const mine = vow('readings', 3)
  const events = [before, mine, reading(0), reading(0, 'gita'), reading(2)]
  expect(standing(mine, events, book, addDays(start, 2))).toMatchObject({ done: 2, total: 3, doneToday: true, lastDay: addDays(start, 3) })
  expect(standing(mine, [...events, reading(3), reading(4)], book, addDays(start, 9))).toMatchObject({ done: 3, total: 3 })
  expect(standing(mine, [...events, reading(3)], book, addDays(start, 9)).next).toBeUndefined()
})

test('the newest vow is kept until it is stopped, and an older one does not come back', () => {
  const [first, second] = [vow('parts', 5), vow('readings', 3)]
  const stop: SavedEvent = { ...base(1), kind: 'vow-end', vow: second.id }
  expect(currentVow([])).toBeUndefined()
  expect(currentVow([second, first])).toBe(second)
  expect(currentVow([first, second, stop])).toBeUndefined()
})

test('a vow is saved in a file, and is not practice until something is read', () => {
  const mine = { ...vow('parts', 5), intention: 'For my mother' }
  const saved = { ...emptyProgress(), events: [mine, part(0, mine, 'v4')] }
  expect(parseProgress(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
  expect(() => parseProgress({ ...saved, events: [{ ...mine, count: 0 }] })).toThrow()
  expect(streak([mine], start).days).toBe(0)
  expect(streak(saved.events, start).days).toBe(1)
})

test('says which verses are next', () => {
  const vsn = texts.find(({ id }) => id === 'vsn')!
  const gita = texts.find(({ id }) => id === 'gita')!
  const names = vsn.verses.filter(({ section }) => section === 'names')
  expect(describe(names.slice(42, 57), vsn)).toBe('The thousand names, verses 43 to 57')
  expect(describe(names.slice(42, 43), vsn)).toBe('The thousand names, verse 43')
  expect(describe(gita.verses.slice(45, 49), gita)).toBe('Chapter 1: Arjuna Viṣāda Yoga, verse 46, to Chapter 2: Sāṃkhya Yoga, verse 2')
  expect(describe(book.slice(0, 4), { sections: [{ title: 'One', verses: book }], verses: book })).toBe('Verses 1 to 4')
})

group('sharing out a reading', () => {
  test('every verse is read by one person, in order', () => {
    for (const { verses } of texts) {
      for (const people of [2, 3, 7]) {
        const parts = shareOut(verses, people)
        expect(parts).toHaveLength(Math.min(people, verses.length))
        expect(parts.flat()).toEqual(verses)
      }
    }
  })

  test('a link leads back to the same part, and holds nothing but its first and last verse', () => {
    const vsn = texts.find(({ id }) => id === 'vsn')!
    for (const part of shareOut(vsn.verses, 6)) {
      const address = partAddress(part)
      expect(address).toBe(`#/vow/part/${part[0]!.id}/${part.at(-1)!.id}`)
      const { rest } = parseRoute(address, ['vow'])
      expect(findPart(texts, rest[1], rest[2])).toEqual({ text: vsn, verses: part })
    }
  })

  test('a link that is cut short, turned round or from two texts leads nowhere', () => {
    expect(findPart(texts, 'vsn-names-1', undefined)).toBeUndefined()
    expect(findPart(texts, undefined, undefined)).toBeUndefined()
    expect(findPart(texts, 'vsn-names-4', 'vsn-names-2')).toBeUndefined()
    expect(findPart(texts, 'vsn-names-1', 'gita-12-1')).toBeUndefined()
    expect(findPart(texts, 'vsn-names-4', 'vsn-names-4')?.verses).toHaveLength(1)
  })

  test('only a number of people that can share the text is taken from an address', () => {
    expect(['2', '8', '9', '1', '0', '-3', '2.5', 'x', undefined].map((each) => peopleIn(each, 8))).toEqual([2, 8, ...Array(7).fill(undefined)])
  })

  test('a part that was read is practice, and is saved in a file', () => {
    const read: SavedEvent = { ...base(0), kind: 'shared-part', from: 'vsn-names-1', to: 'vsn-names-9' }
    const saved = { ...emptyProgress(), events: [read] }
    expect(parseProgress(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
    expect(() => parseProgress({ ...saved, events: [{ ...read, to: '' }] })).toThrow()
    expect(streak([read], start).days).toBe(1)
  })
})
