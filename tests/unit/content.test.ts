import { expect, test } from 'vitest'
import { countSyllables, pieceProblem, toDevanagari, toRoman } from '../../app/lib/sanskrit'
import type { Name, Verse } from '../../content/types'
import nameList from '../../content/vsn/names.json'
import sourceList from '../../content/vsn/source-verses.json'
import verseList from '../../content/vsn/name-verses.json'
import { comparable, join, joinAll } from '../../tools/sandhi'

const names = nameList as Name[]
const verses = verseList as Verse[]
const lines = verses.flatMap((verse) => verse.lines.map((line, i) => ({ ...line, where: `verse ${verse.number}, line ${i + 1}`, verse, i })))

/** Lines of the source that do not have 16 syllables. Each must be explained before its verse is published. */
const oddMetre: Record<string, string> = {
  '43.1': 'The source prints a second reading inside the line: "(or virato)"',
  '54.2': 'Not looked at yet',
  '92.1': 'Not looked at yet',
}

test('names run from 1 to 1000 with no gaps or repeats', () => {
  expect(names.map((name) => name.n)).toEqual(Array.from({ length: 1000 }, (_, i) => i + 1))
  for (const name of names) expect(name.meaning, String(name.n)).toBeTruthy()
})

test('published verses hold every one of their names once, in order', () => {
  for (const verse of verses) {
    const used = verse.lines.flatMap((line) => line.words.flatMap((word) => word.name ?? []))
    expect(used, `verse ${verse.number}`).toEqual(names.filter((name) => name.verse === verse.number).map((name) => name.n))
  }
})

test('source lines have 16 syllables unless listed', () => {
  const odd = sourceList.flatMap((verse) =>
    verse.lines.flatMap((line, i) => (countSyllables(line.roman) === 16 ? [] : [`${verse.n}.${i + 1}`])),
  )
  expect(odd).toEqual(Object.keys(oddMetre))
})

test.for(lines)('$where: the printed line matches the source', ({ verse, i, printed, devanagari }) => {
  const source = sourceList.find((item) => item.n === verse.number)!.lines[i]!
  expect({ printed, devanagari }).toEqual({ printed: source.roman, devanagari: source.devanagari })
})

test.for(lines)('$where: both scripts say the same thing', ({ printed, devanagari }) => {
  expect(toRoman(devanagari)).toBe(printed)
  expect(toDevanagari(printed)).toBe(devanagari)
})

test.for(lines)('$where: "easy to say" only adds hyphens, at the start of syllables', ({ printed, easy }) => {
  expect(easy.replaceAll('-', '')).toBe(printed)
  for (const word of easy.split(' ')) {
    const pieces = word.split('-')
    expect(pieceProblem(pieces)).toBeNull()
    for (const piece of pieces) expect(countSyllables(piece), piece).toBeLessThanOrEqual(4)
    if (pieces.length > 1) for (const piece of pieces) expect(countSyllables(piece), piece).toBeGreaterThanOrEqual(2)
  }
})

test.for(lines)('$where: the parts join back into the printed line', ({ printed, words }) => {
  const changes: (string | undefined)[] = []
  let text = ''
  for (const word of words) {
    const whole = joinAll(word.parts)
    expect(comparable(whole.text), word.form).toBe(comparable(word.form))
    expect(word.inside ?? [], word.form).toEqual(whole.changes)
    const joined = text ? join(text, whole.text) : { text: whole.text, change: null }
    changes.push(joined.change ?? undefined)
    text = joined.text
  }
  expect(comparable(text)).toBe(comparable(printed))
  expect(words.map((word) => word.join)).toEqual(changes)
})

test.for(lines)('$where: every printed word leads to a word that explains it', ({ printed, words }) => {
  const covered = new Set(words.flatMap((word) => word.at))
  expect([...covered].sort((a, b) => a - b)).toEqual(printed.split(' ').map((_, i) => i))
})

test('uncertain splits say why', () => {
  for (const { words } of lines)
    for (const word of words)
      if (word.confidence !== 'high') expect(word.note ?? word.alternatives, word.form).toBeTruthy()
})
