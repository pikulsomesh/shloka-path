import { describe, expect, test } from 'vitest'
import { hiddenIn, hidingOrder, roundsFor } from '../../app/by-heart/ladder'
import { isKnown, nextToLearn, toSayAgain } from '../../app/by-heart/next'
import { stepsDone, wordsOf } from '../../app/progress/path'
import { path } from '../../app/progress/verses'

const verses = path.flatMap((level) => level.verses)

test('the lines take turns, and the first word of each stays longest', () => {
  expect(hidingOrder([3, 2]).map(({ line, at }) => `${line}/${at}`)).toEqual(['0/2', '1/1', '0/1', '1/0', '0/0'])
})

describe('every verse of every text', () => {
  test('starts whole, loses a few words in each round, and ends with none', () => {
    for (const verse of verses) {
      const counts = wordsOf(verse).map((line) => line.length)
      const total = counts.reduce((sum, count) => sum + count, 0)
      const sizes = Array.from({ length: roundsFor(total) + 1 }, (_, round) => hiddenIn(counts, round).length)
      expect(sizes[0], verse.id).toBe(0)
      expect(sizes.at(-1), verse.id).toBe(total)
      for (let round = 1; round < sizes.length; round++) expect(sizes[round], verse.id).toBeGreaterThan(sizes[round - 1]!)
    }
  })
})

describe('the next verse', () => {
  const [first, second, third] = verses as [(typeof verses)[0], (typeof verses)[0], (typeof verses)[0]]
  const said = (...ids: string[]) =>
    stepsDone(ids.map((verse, at) => ({ id: String(at), at, day: '2026-12-22', kind: 'step', verse, step: 'memory', rating: 'easy' })))

  test('is the first one not known, going on from the verse just said', () => {
    expect(nextToLearn(said())).toBe(first)
    expect(nextToLearn(said(first.id))).toBe(second)
    expect(nextToLearn(said(second.id), second)).toBe(third)
  })

  test('goes back to the start for verses that were skipped, and ends when all are known', () => {
    const all = verses.map(({ id }) => id)
    expect(nextToLearn(said(...all.slice(1)), verses.at(-1))).toBe(first)
    expect(nextToLearn(said(...all), first)).toBeUndefined()
    expect(isKnown(said(first.id), first)).toBe(true)
  })

  test('leaves out due verses that the text no longer has', () => {
    expect(toSayAgain(['gone-1', second.id])).toEqual([second])
  })
})
