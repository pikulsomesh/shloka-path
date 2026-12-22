import { describe, expect, test } from 'vitest'
import type { Verse } from '../../content/types'
import { BEGINNING_MISSING, joinAfter, joinLevels, nextJoin, textInUse } from '../../app/by-heart/joins'
import { findVerse, texts } from '../../app/lib/text'
import type { SavedEvent } from '../../app/progress/format'
import { joinStates } from '../../app/progress/schedule'
import { lessonFor } from '../../app/progress/verses'

const joinsOf = (textId: string) => joinLevels(textId).flatMap(({ joins }) => joins)
const said = (...after: string[]): SavedEvent[] =>
  after.map((after, at) => ({ id: String(at), at, day: '2026-12-22', kind: 'join', after, rating: 'easy' }))
const tried = (...after: string[]) => joinStates(said(...after))
const nobody = () => false

/** Verses of the Gītā that end with the line of an earlier verse. The page says which verse it is after, so nobody has to guess. */
const SAME_END = ['gita-2-68', 'gita-4-11']

describe('the joins between verses', () => {
  test('every text has some, and every last line belongs to one verse only', () => {
    for (const text of texts) {
      const joins = joinsOf(text.id)
      expect(joins.length, text.id).toBeGreaterThan(0)
      const ends = joins.filter(({ from }) => !SAME_END.includes(from.id)).map(({ from }) => from.lines.at(-1)!.printed)
      expect(new Set(ends).size, text.id).toBe(ends.length)
    }
  })

  test('lead to the verse that follows, also from the opening verses into the names', () => {
    for (let number = 1; number < 107; number++) expect(joinAfter(`vsn-names-${number}`)?.to.id).toBe(`vsn-names-${number + 1}`)
    expect(joinAfter('lsn-dhyana-1')?.to.id).toBe('lsn-names-1')
  })

  test('are left out next to prose, where a verse or its beginning is missing, and between parts that stand alone', () => {
    for (const text of texts) {
      for (const { from, to } of joinsOf(text.id)) expect([from.metre, to.metre], from.id).not.toContain('prose')
    }
    expect(joinAfter('lsn-closing-31')).toBeUndefined()
    for (const id of BEGINNING_MISSING) {
      const { text, verse } = findVerse(id)!
      expect(joinAfter(text.verses[text.verses.indexOf(verse) - 1]!.id), id).toBeUndefined()
    }
    const lastOf = (textId: string, section: string) => texts.find(({ id }) => id === textId)!.verses.findLast((verse) => verse.section === section)!
    expect(joinAfter(lastOf('gita', 'chapter-12').id)).toBeUndefined()
    expect(joinAfter(lastOf('prayers', 'waking').id)).toBeUndefined()
  })
})

describe('the next join', () => {
  test('is the first one not tried, going on from the one just said and then from the start', () => {
    const [first, second, third] = joinsOf('vsn')
    expect(nextJoin('vsn', tried(), nobody)).toBe(first)
    expect(nextJoin('vsn', tried(first!.from.id), nobody, first!.from)).toBe(second)
    expect(nextJoin('vsn', tried(second!.from.id), nobody, second!.from)).toBe(third)
    const all = joinsOf('vsn').map(({ from }) => from.id)
    expect(nextJoin('vsn', tried(...all.slice(1)), nobody, lessonFor(all.at(-1)))).toBe(first)
    expect(nextJoin('vsn', tried(...all), nobody)).toBeUndefined()
  })

  test('starts between two verses known by heart, if there are any', () => {
    const known = (verse: Verse) => ['vsn-names-20', 'vsn-names-21'].includes(verse.id)
    expect(nextJoin('vsn', tried(), known)?.from.id).toBe('vsn-names-20')
  })
})

test('the list opens at the text last practised from memory', () => {
  expect(textInUse([])).toBe('vsn')
  expect(textInUse(said('vsn-names-1', 'lsn-names-3'))).toBe('lsn')
  expect(textInUse([{ id: 'a', at: 1, day: '2026-12-22', kind: 'step', verse: 'gita-15-5', step: 'memory', rating: 'easy' }])).toBe('gita')
  expect(textInUse(said('gone-1'))).toBe('vsn')
})
