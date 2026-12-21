import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import sourceList from '../../content/sources/vsn-name-verses.json'
import readingList from '../../content/sources/vsn-readings.json'
import { fitsMetre } from '../../app/lib/metre'
import { countSyllables, toDevanagari, toRoman } from '../../app/lib/sanskrit'
import { names, texts } from '../../app/lib/text'
import { applyReadings, type Reading } from '../../tools/readings'
import { variantsDoc } from '../../tools/variants-doc'

const readings = readingList as Reading[]
const printed = new Map(sourceList.map(({ n, lines }) => [n, applyReadings(n, lines.map((line) => line.roman), readings)]))

test('the wording of all 107 name verses is settled, and fits the metre but for two lines', () => {
  expect(printed.size).toBe(107)
  const odd: string[] = []
  for (const [n, lines] of printed) {
    lines.forEach((line, i) => {
      expect(line, `verse ${n}`).toMatch(/^[a-zāīūṛṝḷṃḥṅñṭḍṇśṣ’ ]+$/)
      expect(toRoman(toDevanagari(line)), `verse ${n}`).toBe(line)
      if (!fitsMetre(countSyllables(line), 'anushtubh')) odd.push(`${n}.${i + 1}: ${countSyllables(line)}`)
    })
  }
  expect(odd).toEqual(['54.2: 17', '92.2: 17'])
})

test('the published name verses use that wording', () => {
  for (const verse of texts.flatMap((text) => text.verses).filter(({ id }) => id.startsWith('vsn-names-')))
    expect(verse.lines.map((line) => line.printed), verse.id).toEqual(printed.get(verse.number!))
})

test('names carry the printed form, and keep the other form beside it', () => {
  for (const reading of readings)
    for (const { name, source, printed, meaning } of reading.names ?? []) {
      expect(names[name - 1]).toMatchObject({ n: name, verse: reading.verse, roman: printed })
      if (meaning) expect(names[name - 1]).toMatchObject({ meaning, meaningSource: 'editorial', other: { roman: source } })
    }
  for (const { n, roman, devanagari } of names) expect(toRoman(devanagari), String(n)).toBe(roman)
})

test('a reading that is not in its line is refused', () => {
  const reading: Reading = { verse: 1, line: 1, source: 'nayaḥ', printed: 'naraḥ', kind: 'word', note: '' }
  expect(applyReadings(1, ['rāmo nayaḥ'], [reading])).toEqual(['rāmo naraḥ'])
  expect(() => applyReadings(1, ['rāmaḥ'], [reading])).toThrow('not there exactly once')
})

test('docs/variants.md is up to date', () => {
  expect(readFileSync(new URL('../../docs/variants.md', import.meta.url), 'utf8')).toBe(variantsDoc(readings))
})

test('every verse outside the names has a meaning, and Sastry covers the dialogue and the closing praise', () => {
  const others = texts.find((text) => text.id === 'vsn')!.verses.filter(({ id, metre }) => !id.startsWith('vsn-names-') && metre !== 'prose')
  expect(others).toHaveLength(64)
  for (const { id, section, number, meaning, commentary } of others) {
    expect(meaning, id).toBeTruthy()
    if (section === 'phalashruti' || (section === 'dialogue' && number! <= 13)) expect(commentary, id).toBeTruthy()
  }
})
