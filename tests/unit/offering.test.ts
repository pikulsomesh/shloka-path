import { expect, test } from 'vitest'
import file from '../../content/offering/vsn.json'
import { names } from '../../app/lib/text'
import { toDevanagari } from '../../app/lib/sanskrit'
import { BEGINNING, LAST, offeringLine, readPace, readPlace, writePlace, type OfferingFile } from '../../app/offering/forms'

const forms = (file as OfferingFile).names
const form = (n: number) => forms[n - 1]!.roman

/** Words that follow the pattern of "sarva", not of an ordinary noun. */
const LIKE_SARVA = [1, 25, 64, 725, 726, 728, 729, 730, 731]
/** Words that look like nouns in -a, and are not. */
const OTHER_STEMS = [90, 612, 929, 942]

test('every one of the thousand names has its form, in order', () => {
  expect(LAST).toBe(names.length)
  expect(forms.map(({ n }) => n)).toEqual(names.map(({ n }) => n))
})

test('each name in -aḥ or -am takes -āya, except the known ones', () => {
  for (const { n, roman } of names) {
    if (!/a[ḥm]$/.test(roman) || LIKE_SARVA.includes(n) || OTHER_STEMS.includes(n)) continue
    expect(form(n), `${n} ${roman}`).toMatch(/āya$/)
    if (!/[ ’]/.test(roman) && ![46, 429, 454, 573, 732].includes(n)) expect(form(n), `${n}`).toBe(roman.replace(/a[ḥm]$/, 'āya'))
  }
})

test('the other names take the ending of their own kind', () => {
  const endings: [RegExp, RegExp][] = [
    [/ātmā$/, /ātmane$/], [/karmā$/, /karmaṇe$/], [/[mv]ān$/, /[mvh]a?te$/], [/[^r]ī$/, /(ine|iṇe)$/], [/[^d]hā$/, /ghne$/], [/iḥ$/, /(aye|iṣe)$/], [/uḥ$/, /(ave|uṣe)$/], [/[ṛi]t$/, /[td]e$/], [/āḥ$/, /ase$/], [/[tṭ]ā$/, /(re|sattāyai)$/],
  ]
  for (const { n, roman } of names)
    for (const [before, after] of endings) if (before.test(roman) && n !== 583) expect(form(n), `${n} ${roman}`).toMatch(after)
  for (const { roman } of forms) expect(roman).toMatch(/(e|ai|āya|sadbhyaḥ)$/)
})

test('n becomes ṇ after r, ṛ or ṣ, but not across a sound of the tongue', () => {
  expect([15, 441, 451, 419, 797, 908].map(form)).toEqual(['sākṣiṇe', 'nakṣatriṇe', 'sarvadarśine', 'parameṣṭhine', 'śṛṅgiṇe', 'cakriṇe'])
})

test('the same name always has the same form', () => {
  const seen = new Map<string, string>()
  for (const { n, roman } of names) {
    expect(form(n), `${n} ${roman}`).toBe(seen.get(roman) ?? form(n))
    seen.set(roman, form(n))
  }
})

test('the lines can be written in every script, and the plural joins with namaḥ', () => {
  expect(offeringLine(form(2))).toBe('oṃ viṣṇave namaḥ')
  expect(offeringLine(form(929))).toBe('oṃ sadbhyo namaḥ')
  for (const { roman } of forms) expect(toDevanagari(offeringLine(roman))).not.toMatch(/[a-zāīūṛṃḥ]/)
})

test('the forms stay marked as unreviewed until Somesh approves them, and doubts are said', () => {
  expect(file.review).toBe('unreviewed')
  for (const n of [1, 25, 46, 64, 188, 512, 725, 728, 896, 903, 942]) expect(forms[n - 1]!.note, String(n)).toBeTruthy()
})

test('a damaged place starts at the first name', () => {
  expect(readPlace(writePlace({ from: 12, now: 43 }))).toEqual({ from: 12, now: 43 })
  for (const value of [undefined, null, 43, '', '0-4', '9-3', '1-1001', 'x']) expect(readPlace(value)).toEqual(BEGINNING)
  expect([readPace(6), readPace(7), readPace(undefined)]).toEqual([6, 0, 0])
})
