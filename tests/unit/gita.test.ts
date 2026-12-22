import { expect, test } from 'vitest'
import { toRoman } from '../../app/lib/sanskrit'
import { findVerse } from '../../app/lib/text'
import source from '../../content/sources/gita-verses.json'
import { comparable } from '../../tools/sandhi'

/** Slips in the open data, with what they should be. */
const SLIPS: Record<string, [wrong: string, right: string]> = {
  'gita-12-17': ['भक्ितमान्', 'भक्तिमान्'],
  'gita-12-19': ['भक्ितमान्', 'भक्तिमान्'],
  'gita-15-4': ['तत्परिमार्गितव्य ', 'तत्परिमार्गितव्यं '],
}

// The open data spells nasals in more than one way, and marks the a that falls silent in mayānagha.
const plain = (roman: string) => comparable(roman).replace(/ā’/g, 'ā').replace(/[nm](?=[snm])/g, 'ṃ')

test('both chapters are whole', () => {
  expect(source.filter(({ id }) => id.startsWith('gita-12-'))).toHaveLength(20)
  expect(source.filter(({ id }) => id.startsWith('gita-15-'))).toHaveLength(20)
})

test.for(source)('$id says the same as the open data', ({ id, devanagari }) => {
  const [wrong, right] = SLIPS[id] ?? ['', '']
  expect(devanagari).toContain(wrong)
  const { speaker, lines } = findVerse(id)!.verse
  const printed = [...(speaker ? [speaker] : []), ...lines].map((line) => line.printed).join('')
  expect(plain(printed)).toBe(plain(toRoman(devanagari.replace(wrong, right).replace(/[।\d.]/g, ''))))
})
