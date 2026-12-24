import { expect, test } from 'vitest'
import { TIMED_METRES, fitsMetre } from '../../app/lib/metre'
import { countSyllables, pieceProblem, toDevanagari, toRoman } from '../../app/lib/sanskrit'
import { languageName, textLanguages } from '../../app/lib/text-language'
import { shelves } from '../../app/lib/shelves.svelte'
import { nameOf, names, namesOf, texts } from '../../app/lib/text'
import sourceList from '../../content/sources/vsn-name-verses.json'
import { identifyMetre } from '../../tools/newtext/metre'
import { comparable, join, joinAll } from '../../tools/sandhi'

const verses = texts.flatMap((text) => text.verses)
const lines = verses.flatMap((verse) => [
  ...(verse.speaker ? [{ ...verse.speaker, where: `${verse.id}, speaker` }] : []),
  ...verse.lines.map((line, i) => ({ ...line, where: `${verse.id}, line ${i + 1}` })),
])

test('names run from 1 to 1000 with no gaps or repeats', () => {
  expect(names.map((name) => name.n)).toEqual(Array.from({ length: 1000 }, (_, i) => i + 1))
  for (const name of names) expect(name.meaning, String(name.n)).toBeTruthy()
})

test('the open data says the same thing in both scripts', () => {
  for (const { n, lines: source } of sourceList)
    for (const { devanagari, roman } of source) if (!roman.includes('(')) expect(toRoman(devanagari), `verse ${n}`).toBe(roman)
})

test('every verse has its own id, and the id starts with the text', () => {
  expect(new Set(verses.map((verse) => verse.id)).size).toBe(verses.length)
  for (const text of texts) for (const { id } of text.verses) expect(id).toMatch(new RegExp(`^${text.id}-[a-z0-9-]+$`))
})

test('every text names its source and licence', () => {
  for (const text of texts) expect(text.source && text.licence && text.title, text.id).toBeTruthy()
})

test('every text says which language it is in, and only Sanskrit goes unnamed', () => {
  for (const text of texts) expect(Object.keys(textLanguages), text.id).toContain(text.language)
  expect([languageName('sa'), languageName('or'), languageName('awa')]).toEqual(['', 'Odia', 'Awadhi'])
})

test('every text stands on one shelf', () => {
  expect(shelves.flatMap((shelf) => shelf.texts.map(({ id }) => id)).toSorted()).toEqual(texts.map(({ id }) => id).toSorted())
  for (const shelf of shelves) expect(shelf.texts.length, shelf.title).toBeGreaterThan(0)
})

test('each text numbers its own names from 1, and every numbered word finds its name there', () => {
  for (const text of texts) {
    const list = namesOf(text.id)
    expect(list.map((name) => name.n), text.id).toEqual(list.map((_, i) => i + 1))
    for (const verse of text.verses)
      for (const word of verse.lines.flatMap((line) => line.words)) expect(nameOf(word), `${verse.id}: ${word.form}`).toBe(word.name ? list[word.name - 1] : undefined)
    const used = text.verses.flatMap((verse) => verse.lines.flatMap((line) => line.words.flatMap((word) => word.name ?? [])))
    if (text.id !== 'vsn') expect(used.toSorted((a, b) => a - b), text.id).toEqual(list.map((name) => name.n))
  }
})

test('the Lalitā Sahasranāma has 183 verses in order and 1,000 names, each with a meaning', () => {
  expect(verses.filter((verse) => verse.id.startsWith('lsn-names-')).map((verse) => verse.number)).toEqual(Array.from({ length: 183 }, (_, i) => i + 1))
  const list = namesOf('lsn')
  expect(list).toHaveLength(1000)
  for (const { n, devanagari, roman, meaning } of list) {
    expect(meaning, String(n)).toBeTruthy()
    expect(toRoman(devanagari)).toBe(roman)
  }
  // The fifth and eighth hundreds end here in the 1985 edition of Bhāskararāya's commentary too.
  expect([500, 800, 1000].map((n) => list[n - 1]!.roman)).toEqual(['māṃsaniṣṭhā', 'rasaśevadhiḥ', 'lalitāmbikā'])
})

const nameVerses = verses.filter((verse) => verse.id.startsWith('vsn-names-'))

test('name verses run in order and hold every one of their names once', () => {
  const numbers = nameVerses.map((verse) => verse.number!)
  expect(numbers).toEqual(numbers.toSorted((a, b) => a - b))
  for (const verse of nameVerses) {
    const used = verse.lines.flatMap((line) => line.words.flatMap((word) => word.name ?? []))
    expect(used.toSorted((a, b) => a - b), verse.id).toEqual(names.filter((name) => name.verse === verse.number).map((name) => name.n))
  }
})

test.for(nameVerses)('$id: the printed lines match the open data, or say how they differ', ({ number, lines: printed }) => {
  const source = sourceList.find((item) => item.n === number)!.lines
  expect(printed.length).toBe(source.length)
  printed.forEach((line, i) => {
    if (line.printed !== source[i]!.roman) expect(line.variants?.map((variant) => variant.reading)).toContain(source[i]!.roman)
  })
})

test.for(verses)('$id: the metre is right, or the reason is given', ({ id, metre, metreNote, lines: printed }) => {
  // Beats are measured on the whole verse, syllables line by line. A song has a beat of its own, which only its note can
  // explain. The songs of the Gīta Govinda need no note, because songs.test.ts counts them.
  const counted = metre === 'song' && /^(gita-govinda|dashavatara)-/.test(id)
  const fits = counted || (TIMED_METRES.has(metre) ? identifyMetre(printed.map((line) => line.printed))?.id === metre : printed.every((line) => fitsMetre(countSyllables(line.printed), metre)))
  if (metreNote) expect(fits, 'has a metreNote that it does not need').toBe(false)
  else expect(printed.map((line) => countSyllables(line.printed)), metre).toSatisfy(() => fits)
})

test.for(lines)('$where: is clean text that survives a change of script', ({ printed }) => {
  expect(printed).toMatch(/^\S+( \S+)*$/)
  expect(printed).not.toMatch(/[ēō|।॥\d()'-]/)
  expect(printed).toBe(printed.normalize('NFC'))
  expect(toRoman(toDevanagari(printed))).toBe(printed)
})

test.for(lines)('$where: "easy to say" only adds hyphens, at the start of syllables', ({ printed, easy, words }) => {
  expect(easy.replaceAll('-', '')).toBe(printed)
  const openingOf = (text: string) => /^[^aāiīuūṛṝḷeo]*[aāiīuūṛṝḷeo]/.exec(text)?.[0]
  // A piece of one syllable is only allowed when it is a real word or part, such as śrīr in śrīr-vijayo.
  const short = new Set(words.flatMap((word) => word.parts).filter((part) => countSyllables(part) === 1).map(openingOf))
  for (const word of easy.split(' ')) {
    const pieces = word.split('-')
    expect(pieceProblem(pieces)).toBeNull()
    for (const piece of pieces) expect(countSyllables(piece), piece).toBeLessThanOrEqual(4)
    if (pieces.length > 1) for (const piece of pieces) expect(countSyllables(piece) > 1 || short.has(openingOf(piece)), `${piece} is one syllable`).toBe(true)
  }
})

test.for(lines)('$where: the parts join back into the printed line', ({ printed, words }) => {
  const changes: (string | undefined)[] = []
  let text = ''
  let before = ''
  for (const word of words) {
    const whole = joinAll(word.parts)
    expect(comparable(whole.text), word.form).toBe(comparable(word.form))
    expect(word.inside ?? [], word.form).toEqual(whole.changes)
    const usual = text ? join(text, whole.text, before) : { text: whole.text, change: null }
    if (word.apart) expect(usual.change, `${word.form} is kept apart, but nothing would change`).not.toBeNull()
    const joined = word.apart ? { text: text + whole.text, change: null } : usual
    changes.push(joined.change ?? undefined)
    text = joined.text
    before = whole.text
  }
  expect(comparable(text)).toBe(comparable(printed))
  expect(words.map((word) => word.join)).toEqual(changes)
})

test.for(lines)('$where: every printed word leads to a word that explains it', ({ printed, words }) => {
  const covered = new Set(words.flatMap((word) => word.at))
  expect([...covered].sort((a, b) => a - b)).toEqual(printed.split(' ').map((_, i) => i))
})

test('words kept apart against the usual sound change say why', () => {
  for (const { words, where } of lines) for (const word of words) if (word.apart) expect(word.note, `${where}: ${word.form}`).toBeTruthy()
})

test('uncertain splits say why', () => {
  for (const { words, where } of lines)
    for (const word of words)
      if (word.confidence !== 'high') expect(word.note ?? word.alternatives, `${where}: ${word.form}`).toBeTruthy()
})
