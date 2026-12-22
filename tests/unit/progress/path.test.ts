import { describe, expect, test } from 'vitest'
import type { Rating, SavedEvent, Step } from '../../../app/progress/format'
import { practisedLast } from '../../../app/progress/verses'
import { levels, nextLesson, nextStep, stepsDone, versesDone, verseOf, wordsOf, type PathVerse } from '../../../app/progress/path'

const make = (section: string, count: number): PathVerse[] =>
  Array.from({ length: count }, (_, index) => ({ id: `vsn-${section}-${index + 1}`, section, lines: [] }))
const book = [...make('opening', 12), ...make('names', 107), ...make('closing', 33)]

let id = 0
const tried = (verse: string, step: Step, rating?: Rating): SavedEvent =>
  ({ id: String(++id), at: id, day: '2026-12-21', kind: 'step', verse, step, rating })
const whole = (verse: string) => [tried(verse, 'hear'), tried(verse, 'pieces', 'easy'), tried(verse, 'line', 'shaky'), tried(verse, 'memory', 'easy')]

describe('levels', () => {
  const path = levels(book)

  test('name verses make 11 levels, and the opening and closing are levels of their own', () => {
    const names = path.filter((level) => level.section === 'names')
    expect(names.map((level) => level.verses.length)).toEqual([...Array(10).fill(10), 7])
    expect(names[10]).toMatchObject({ id: 'names-11', number: 11 })
    expect(path.slice(11).map((level) => [level.id, level.number, level.verses.length])).toEqual([['opening', null, 12], ['closing', null, 33]])
  })

  test('hold every verse once', () => {
    const ids = path.flatMap((level) => level.verses.map((verse) => verse.id))
    expect(ids.toSorted()).toEqual(book.map((verse) => verse.id).toSorted())
  })

  test('keep a verse in the same level as more of the text is added', () => {
    expect(levels(make('names', 10))[0]).toEqual(path[0])
  })
})

describe('steps', () => {
  test('come in order, and a missed try has to be repeated', () => {
    const events = [tried('v', 'hear')]
    expect(nextStep(stepsDone(events), 'v')).toBe('pieces')
    events.push(tried('v', 'pieces', 'missed'))
    expect(nextStep(stepsDone(events), 'v')).toBe('pieces')
    events.push(tried('v', 'pieces', 'shaky'), tried('v', 'line', 'easy'), tried('v', 'memory', 'easy'))
    expect(nextStep(stepsDone(events), 'v')).toBe(null)
  })

  test('stay done when a later practice goes badly', () => {
    expect(nextStep(stepsDone([...whole('v'), tried('v', 'memory', 'missed')]), 'v')).toBe(null)
  })
})

test('the next lesson is the first unfinished verse, until the text is done', () => {
  const path = levels(book)
  expect(nextLesson(path, stepsDone([]))).toMatchObject({ verse: { id: 'vsn-names-1' }, step: 'hear' })
  const level = path[0]!.verses.flatMap((verse) => whole(verse.id))
  expect(versesDone(stepsDone(level), path[0]!)).toBe(10)
  expect(nextLesson(path, stepsDone(level))).toMatchObject({ level: { id: 'names-2' }, verse: { id: 'vsn-names-11' } })
  expect(nextLesson(path, stepsDone(book.flatMap((verse) => whole(verse.id))))).toBe(null)
})

test('words keep their key when a break changes', () => {
  const verse = (easy: string): PathVerse => ({ id: 'vsn-names-107', section: 'names', lines: [{ printed: 'rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ', easy }] })
  const [first] = wordsOf(verse('rathāṅga-pāṇi-rakṣobhyaḥ sarva-praharaṇā-yudhaḥ'))
  expect(first![1]).toEqual({ key: 'vsn-names-107/0/1', printed: 'sarvapraharaṇāyudhaḥ', easy: 'sarva-praharaṇā-yudhaḥ' })
  const [changed] = wordsOf(verse('rathāṅga-pāṇi-rakṣobhyaḥ sarvapraha-raṇāyudhaḥ'))
  expect(changed!.map((word) => word.key)).toEqual(first!.map((word) => word.key))
  expect(verseOf(first![1]!.key)).toBe('vsn-names-107')
})

test('the text practised last is the one of the newest try, in whatever order the tries were saved', () => {
  const at = (verse: string, time: number) => ({ ...tried(verse, 'hear'), at: time })
  expect(practisedLast([])).toBe('vsn')
  expect(practisedLast([at('madhurashtakam-1', 9), at('vsn-names-1', 5), at('a-verse-that-is-gone', 20)])).toBe('madhurashtakam')
})
