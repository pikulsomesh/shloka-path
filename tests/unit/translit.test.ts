import { describe, expect, test } from 'vitest'
import { display, normaliseRoman, roundTripProblem, toDevanagari, toRoman } from '../../app/lib/translit'

const pairs: [roman: string, devanagari: string][] = [
  ['viśvaṃ viṣṇurvaṣaṭkāro bhūtabhavyabhavatprabhuḥ |', 'विश्वं विष्णुर्वषट्कारो भूतभव्यभवत्प्रभुः ।'],
  ['rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ ||', 'रथाङ्गपाणिरक्षोभ्यः सर्वप्रहरणायुधः ॥'],
  ["nayo'nayaḥ", 'नयोऽनयः'],
  ['ṛtuḥ sudarśanaḥ kālaḥ', 'ऋतुः सुदर्शनः कालः'],
  ['aiśvaryam auṣadham', 'ऐश्वर्यम् औषधम्'],
  ['oṃ namo nārāyaṇāya', 'ॐ नमो नारायणाय'],
  ['oṃkāraḥ', 'ओंकारः'],
  ['kḷptaḥ pitṝn', 'कॢप्तः पितॄन्'],
  ['īḻe', 'ईळे'],
  ['tām̐l lokān', 'ताँल् लोकान्'],
  ['praüga naï', 'प्रउग नइ'],
  ['107', '१०७'],
]

describe('Roman and Devanagari', () => {
  test.each(pairs)('%s', (roman, devanagari) => {
    expect(toDevanagari(roman)).toBe(devanagari)
    expect(toRoman(devanagari)).toBe(roman)
  })

  test('every consonant with every vowel survives the trip', () => {
    const consonants = 'k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l ḻ v ś ṣ s h'.split(' ')
    const vowels = 'a ā i ī u ū ṛ ṝ ḷ ḹ e ai o au'.split(' ')
    for (const consonant of consonants) {
      for (const vowel of vowels) {
        for (const end of ['', 'ṃ', 'ḥ', 'm̐', 't']) expect(roundTripProblem(vowel + consonant + vowel + end)).toBeNull()
      }
    }
  })

  test('hyphens stay where they are', () => {
    expect(toDevanagari('rathāṅga-pāṇi-rakṣobhyaḥ')).toBe('रथाङ्ग-पाणि-रक्षोभ्यः')
    expect(toDevanagari('śrīmān-keśavaḥ')).toBe('श्रीमान्-केशवः')
    expect(roundTripProblem('śrīmān-keśavaḥ')).toBeNull()
  })

  test('other spellings of the same sound are read alike', () => {
    expect(normaliseRoman('Gōvindaṁ nayō’nayaḥ')).toBe("govindaṃ nayo'nayaḥ")
    expect(toDevanagari('kr̥ṣṇa')).toBe('कृष्ण')
    expect(roundTripProblem('Gōvindaṁ')).toBeNull()
  })

  test('letters that are not Sanskrit are reported', () => {
    expect(roundTripProblem('viṣṇu (or virato) x')).toContain('"x"')
    expect(roundTripProblem('fala')).toContain('"f"')
  })

  test('k followed by h cannot be told from kh in Roman, so Devanagari sources need their own comparison', () => {
    expect(toRoman('वाक्हरि')).toBe('vākhari')
    expect(toDevanagari('vākhari')).toBe('वाखरि')
  })
})

describe('display', () => {
  test('long e and o are marked only when asked for', () => {
    expect(display("namo'stu te", 'roman')).toBe('namo’stu te')
    expect(display("namo'stu te", 'roman', true)).toBe('namō’stu tē')
    expect(display('daivaṃ gauḥ', 'roman', true)).toBe('daivaṃ gauḥ')
    expect(display('namo te', 'devanagari', true)).toBe('नमो ते')
  })
})
