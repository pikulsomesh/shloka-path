import { describe, expect, test } from 'vitest'
import { clipVerse, namesOf } from '../../app/books/clips'
import { clipsOf } from '../../app/player/catalog'
import { countLines, restOf, sortClips, type MadeClip, type Spoken } from '../../tools/clips'

const spoken: Spoken = new Map([
  ['a', { work: 'vsn', metre: 'anushtubh', lines: ['viśvaṃ viṣṇur', 'vaṣaṭkāro'] }],
  ['book-1-5', { work: 'book', lines: ['tasya pālayataḥ'] }],
])
const clip = (verse: string, line: number, text: string, more: Partial<MadeClip> = {}): MadeClip => ({
  id: `${verse}-${line + 1}`, verse, line, src: `audio/${verse}-${line + 1}.mp3`, seconds: 4.5, bytes: 100, sha256: 'abcdef0123456789', text, screen: { result: 'pass' }, ...more,
})

describe('the lists of clips that the app loads', () => {
  test('are sorted by text or long book, and give back every clip', () => {
    const { list, files } = sortClips([clip('a', 0, 'viśvaṃ viṣṇur'), clip('book-1-5', 0, 'tasya pālayataḥ')], {}, spoken)
    expect(list).toEqual({ vsn: { a: [[0, 4.5, 'abcdef01']] }, book: { 'book-1-5': [[0, 4.5, 'abcdef01']] } })
    expect(files.vsn).toEqual([['a-1', 100, 'abcdef0123456789']])
    expect(clipsOf(list.vsn!)).toEqual([{ id: 'a-1', verse: 'a', line: 0, src: 'audio/a-1.mp3', seconds: 4.5, sha256: 'abcdef01' }])
  })

  test('leave out clips that failed their check, no longer match the text, or have no verse', () => {
    const { list, files } = sortClips([
      clip('a', 0, 'viśvaṃ viṣṇur', { screen: { result: 'mismatch' } }),
      clip('a', 1, 'an older spelling'),
      clip('gone', 0, 'viśvaṃ viṣṇur'),
    ], {}, spoken)
    expect([list, files]).toEqual([{}, {}])
  })

  test('take word times only from the very clip and text they were made for', () => {
    const times = (sha256: string, words: number[]) => sortClips([clip('a', 0, 'viśvaṃ viṣṇur')], { 'a-1': { sha256, words } }, spoken).times.vsn?.['a-1']
    expect(times('abcdef01', [0.1, 1])).toEqual([0, 0.1, 1])
    expect(times('99999999', [0.1, 1])).toBeUndefined()
    expect(times('abcdef01', [0.1, 1, 2])).toBeUndefined()
  })

  test('refuse a clip whose name does not follow from its verse', () => {
    expect(() => sortClips([clip('a', 0, 'viśvaṃ viṣṇur', { src: 'audio/other.mp3' })], {}, spoken)).toThrow('a-1')
  })
})

test('every block of a long book that is chanted has a lasting name', () => {
  const lines = ['x']
  expect(namesOf([{ number: '27', lines }, { lines }, { lines: [] }, { prose: true, lines }, { number: '28', lines }, { prose: true, lines }]))
    .toEqual(['27', '27-after', undefined, undefined, '28', 'end'])
  expect(clipVerse('devi-mahatmyam', 1, '1', '10', '27-after')).toBe('devi-mahatmyam-10-27-after')
  expect(clipVerse('ramayana', 7, '5', '1', '3')).toBe('ramayana-5-1-3')
})

test('the review page also gets the clips that must not be played', () => {
  const clips = [clip('a', 0, 'viśvaṃ viṣṇur'), clip('a', 1, 'vaṣaṭkāro', { screen: { result: 'mismatch' } })]
  const rest = restOf(clips, sortClips(clips, {}, spoken).files)
  expect(rest.map(({ id, screen }) => [id, screen.result])).toEqual([['a-2', 'mismatch']])
  expect(rest[0]).not.toHaveProperty('bytes')
})

test('a long book says how many of its lines can be heard', () => {
  const more: Spoken = new Map([...spoken, ['book-1-6', { work: 'book', lines: ['one', 'two'] }]])
  const { list } = sortClips([clip('book-1-5', 0, 'tasya pālayataḥ')], {}, more)
  expect(countLines(list, more)).toEqual({ book: [1, 3] })
})
