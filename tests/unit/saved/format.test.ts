import { describe, expect, test } from 'vitest'
import { FormatError } from '../../../app/progress/format'
import { addKept, change, keptInFile, readKept, type AllKept } from '../../../app/saved/format'

test('an entry goes away only when it has neither a heart nor a note', () => {
  let all = change({}, 'vsn-names-7', { favourite: true }, 5)
  all = change(all, 'vsn-names-7', { note: 'For Amma' }, 9)
  expect(all).toEqual({ 'vsn-names-7': { at: 5, favourite: true, note: 'For Amma' } })
  all = change(all, 'vsn-names-7', { favourite: false }, 10)
  expect(all['vsn-names-7']?.note).toBe('For Amma')
  expect(change(all, 'vsn-names-7', { note: ' ' }, 11)).toEqual({})
})

test('what the browser saved is read back, without anything damaged', () => {
  const good = { at: 1, favourite: true }
  expect(readKept(JSON.stringify({ a: good, b: { note: 3 }, c: null }))).toEqual({ a: good })
  for (const bad of [null, 'x{', '[]', '3', 'null']) expect(readKept(bad)).toEqual({})
})

describe('a file', () => {
  const here: AllKept = { a: { at: 5, favourite: true, note: 'mine' }, b: { at: 6, note: 'only here' } }

  test('from before favourites existed has none, and a damaged one is refused', () => {
    expect(keptInFile({ events: [] })).toEqual({})
    for (const kept of [[], 'x', { a: { at: 'now' } }, { a: { at: 1, note: 2 } }]) {
      expect(() => keptInFile({ kept })).toThrow(FormatError)
    }
  })

  test('adds, and never removes or overwrites a note', () => {
    const file: AllKept = { a: { at: 2, note: 'theirs' }, c: { at: 3, favourite: true } }
    const all = addKept(here, file)
    expect(all).toEqual({ a: { at: 2, favourite: true, note: 'mine\n\ntheirs' }, b: here.b, c: file.c })
    expect(addKept(all, file)).toEqual(all)
    expect(addKept(all, all)).toEqual(all)
  })

  test('with a longer copy of the same note replaces the shorter one', () => {
    expect(addKept(here, { a: { at: 9, note: 'mine, and more' } }).a?.note).toBe('mine, and more')
  })
})
