import { expect, test } from 'vitest'
import type { LineResult } from '../../app/coach/types'
import { shownSyllables } from '../../app/chant-check/syllables'
import { tipFor } from '../../app/chant-check/tips'
import { threadsFor } from '../../app/chant-check/ear.svelte'

test('gives advice only for a single clear difference', () => {
  const pairs = {
    'kā ka': 'hold', 'ka kā': 'short', 'bhū bū': 'breath', 'ba bha': 'no-breath', 'maḥ ma': 'visarga', 'śvaṃ śva': 'nasal', 'vat va': 'ending',
    'śa sa': 'palatal', 'ṣa śa': 'curled-hiss', 'sa śa': 'plain-s', 'ṭa ta': 'curled', 'ta ṭa': 'dental', 'ṇa na': 'curled',
    'ka ga': 'other', 'kā ga': 'other', 'viś vi': 'ending', 'kau ko': 'other', 'ka ': 'missing',
  }
  for (const [pair, tip] of Object.entries(pairs)) {
    const [wanted, heard] = pair.split(' ')
    expect(`${pair}: ${tipFor(wanted!, heard!)}`).toBe(`${pair}: ${tip}`)
  }
})

const result = (texts: string[]): LineResult => ({
  status: 'scored', extras: [], readings: [], syllables: texts.map((text) => ({ text, verdict: 'good', heard: text, margin: 1 })),
})

test('finds the word of each syllable, also where a syllable reaches into the next word', () => {
  const shown = shownSyllables('viśvaṃ viṣṇur’eva', result(['viś', 'vaṃ', 'viṣ', 'ṇu', 're', 'va']))
  expect(shown.map(({ word }) => word)).toEqual([0, 0, 1, 1, 1, 1])
  expect(shown.map(({ begins }) => begins)).toEqual([true, false, true, false, false, false])
  expect(shownSyllables('tat sat', result(['tat', 'sat'])).map(({ word }) => word)).toEqual([0, 1])
})

test('never starts a syllable with ṃ', () => {
  expect(shownSyllables('oṃ aśoka', result(['o', 'ṃa', 'śo', 'ka'])).map(({ text, word }) => `${text}${word}`)).toEqual(['oṃ0', 'a1', 'śo1', 'ka1'])
})

test('leaves room for the page on small processors', () => {
  expect([1, 2, 3, 4, 8, 12].map(threadsFor)).toEqual([1, 1, 2, 2, 4, 4])
})
