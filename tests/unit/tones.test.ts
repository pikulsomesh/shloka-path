import { expect, test } from 'vitest'
import { toDevanagari, toRoman } from '../../app/lib/sanskrit'
import { toScript } from '../../app/lib/scripts'
import { drawTones, hasTones, romanTones, withoutTones } from '../../app/lib/tones'
import { markLine } from '../../app/reader/marks'

const line = 'sa॒hasra॑śīrṣā॒ puru॑ṣaḥ'

test('tone marks survive a change of script and can be taken away', () => {
  expect(toDevanagari(line)).toBe('स॒हस्र॑शीर्षा॒ पुरु॑षः')
  expect(toRoman(toDevanagari(line))).toBe(line)
  expect(hasTones(line)).toBe(true)
  expect(withoutTones(line)).toBe('sahasraśīrṣā puruṣaḥ')
  expect(romanTones('pu॑ru॒ā᳚')).toBe('pu\u030dru\u0331ā\u030e')
})

test('in Roman letters the marks are drawn on their vowels', () => {
  expect(drawTones(`tv${romanTones('ai॒va॑ pā᳚')}`)).toBe('tv<span class="low">ai</span>v<span class="high">a</span> p<span class="high-long">ā</span>')
})

test('in Indian scripts the tone mark follows a dot or a visarga', () => {
  expect(toScript('śāntiḥ', 'devanagari')).toBe('शान्तिः')
  expect(toScript('śānti॑ḥ', 'devanagari')).toBe('शान्तिः॑')
  expect(toScript('sa॒ṃ', 'telugu')).toBe('సం॒')
  expect(toScript('eda॒ꣳ', 'devanagari')).toBe('एदꣳ॒')
  expect(toScript('edaꣳ', 'telugu')).toBe(toScript('edam̐', 'telugu'))
})

test('a tone mark stays with its vowel when the vowel is marked as long', () => {
  const runs = markLine({ printed: 'śīrṣā॒ pu॑', easy: '', words: [] }, 'printed', 'prose', 'roman').flat().flatMap((piece) => piece.runs)
  expect(runs.filter((run) => run.long).map((run) => run.roman)).toEqual(['ī', 'ā॒'])
})
