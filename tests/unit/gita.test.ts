import { expect, test } from 'vitest'
import { toRoman } from '../../app/lib/sanskrit'
import { findText, findVerse } from '../../app/lib/text'
import source from '../../content/sources/gita-verses.json'
import { comparable } from '../../tools/sandhi'

/** Slips in the open data, with what they should be. */
const SLIPS: Record<string, [wrong: string, right: string][]> = {
  'gita-1-34': [['श्चशुराः', 'श्वशुराः']],
  'gita-2-8': [['मृद्धम्राज्यं', 'मृद्धं राज्यं']],
  'gita-2-31': [['युद्धाछ्रेयो', 'युद्धाच्छ्रेयो']],
  'gita-2-33': [['चैत्त्व', 'चेत्त्व']],
  'gita-4-29': [['प्राण प्राणे', 'प्राणं प्राणे']],
  'gita-5-8': [['ृणवन्', 'ृण्वन्']],
  'gita-6-32': [['सः योगी', 'स योगी']],
  'gita-6-35': [['चलं।अ', 'चलम्।अ']],
  'gita-9-21': [['एव त्रयी', 'एवं त्रयी']],
  'gita-10-41': [['तेजोंऽश', 'तेजोऽंश']],
  'gita-11-21': [['सुरसङ्घाः', 'सुरसङ्घा']],
  'gita-11-28': [['मुखाः', 'मुखा']],
  'gita-11-54': [['शक्यमहम', 'शक्य अहम'], ['दृष्टुं', 'द्रष्टुं']],
  'gita-13-7': [['चेतनाधृतिः', 'चेतना धृतिः']],
  'gita-13-12': [['यदतोन्यथा', 'यदतोऽन्यथा']],
  'gita-13-24': [['गुणैःसह', 'गुणैः सह']],
  'gita-15-4': [['तत्परिमार्गितव्य ', 'तत्परिमार्गितव्यं ']],
  'gita-16-1': [['शुद्धिः ज्ञान', 'शुद्धिर्ज्ञान']],
  'gita-16-20': [['असुरीं', 'आसुरीं']],
  'gita-17-23': [['तत्सदिति', 'ओं तत्सदिति']],
  'gita-17-25': [['काङ्क्षि।', 'काङ्क्षिभिः।']],
}

/** Slips of typing that come back many times: an i sign in the wrong place, śṛ written śrṛ, a dot for the long ṝ. */
const retype = (devanagari: string) =>
  devanagari.replace(/्ि((?:.्)*.)/g, '्$1ि').replaceAll('श्रृ', 'शृ').replaceAll('\u0943\u093c', 'ॄ').replaceAll('\u093c', '').replaceAll('ँ', 'ं')

/** How many verses each chapter has. Some editions leave out 13.1 and count 700 in all. */
const VERSES = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78]

// The open data spells nasals in more than one way, and marks the a that falls silent in mayānagha.
const plain = (roman: string) => comparable(roman).replace(/ā’/g, 'ā').replace(/[nm](?=[snm])/g, 'ṃ')

test('every chapter is whole and in order', () => {
  const ids = VERSES.flatMap((count, chapter) => Array.from({ length: count }, (_, n) => `gita-${chapter + 1}-${n + 1}`))
  expect(source.map(({ id }) => id)).toEqual(ids)
  expect(findText('gita')!.verses.map(({ id }) => id)).toEqual(ids)
})

test.for(source)('$id says the same as the open data', ({ id, devanagari }) => {
  let right = retype(devanagari)
  for (const [wrong, correct] of SLIPS[id] ?? []) {
    expect(right).toContain(wrong)
    right = right.replace(wrong, correct)
  }
  const { speaker, lines } = findVerse(id)!.verse
  const printed = [...(speaker ? [speaker] : []), ...lines].map((line) => line.printed).join('')
  expect(plain(printed)).toBe(plain(toRoman(right.replace(/[।\d.]/g, ''))))
})
