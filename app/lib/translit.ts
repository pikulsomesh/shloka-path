/**
 * Roman (IAST) and Devanagari, in both directions.
 *
 * Roman text is the master copy. Everything here keeps spaces, hyphens and line ends, so the
 * "easy to say" view can be shown in either script.
 *
 * Conventions: ḷ is the vowel ऌ, as in kḷpta, and ḻ is the consonant ळ. Vowels that stand side by
 * side are written with two dots, so aï is अइ and ai is ऐ.
 */

export type Script = 'roman' | 'devanagari'

const VOWELS: [roman: string, letter: string, sign: string][] = [
  ['ai', 'ऐ', 'ै'],
  ['au', 'औ', 'ौ'],
  ['a', 'अ', ''],
  ['ā', 'आ', 'ा'],
  ['i', 'इ', 'ि'],
  ['ī', 'ई', 'ी'],
  ['u', 'उ', 'ु'],
  ['ū', 'ऊ', 'ू'],
  ['ṛ', 'ऋ', 'ृ'],
  ['ṝ', 'ॠ', 'ॄ'],
  ['ḷ', 'ऌ', 'ॢ'],
  ['ḹ', 'ॡ', 'ॣ'],
  ['e', 'ए', 'े'],
  ['o', 'ओ', 'ो'],
]

const CONSONANTS: [roman: string, letter: string][] = [
  ['kh', 'ख'], ['gh', 'घ'], ['ch', 'छ'], ['jh', 'झ'], ['ṭh', 'ठ'], ['ḍh', 'ढ'], ['th', 'थ'], ['dh', 'ध'], ['ph', 'फ'], ['bh', 'भ'],
  ['k', 'क'], ['g', 'ग'], ['ṅ', 'ङ'], ['c', 'च'], ['j', 'ज'], ['ñ', 'ञ'], ['ṭ', 'ट'], ['ḍ', 'ड'], ['ṇ', 'ण'],
  ['t', 'त'], ['d', 'द'], ['n', 'न'], ['p', 'प'], ['b', 'ब'], ['m', 'म'],
  ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['ḻ', 'ळ'], ['v', 'व'], ['ś', 'श'], ['ṣ', 'ष'], ['s', 'स'], ['h', 'ह'],
]

const OTHERS: [roman: string, letter: string][] = [
  ['m̐', 'ँ'], ['ṃ', 'ं'], ['ḥ', 'ः'], ["'", 'ऽ'], ['||', '॥'], ['|', '।'],
  ...[...'०१२३४५६७८९'].map((letter, digit): [string, string] => [String(digit), letter]),
]

const VIRAMA = '्'

const letterOf = new Map(VOWELS.map(([roman, letter]) => [roman, letter]))
const signOf = new Map(VOWELS.map(([roman, , sign]) => [roman, sign]))
const consonantOf = new Map(CONSONANTS)
const otherOf = new Map(OTHERS)
const romanOf = new Map([
  ...VOWELS.map(([roman, letter]) => [letter, roman] as const),
  ...[...CONSONANTS, ...OTHERS].map(([roman, letter]) => [letter, roman] as const),
])
const romanOfSign = new Map(VOWELS.filter(([, , sign]) => sign).map(([roman, , sign]) => [sign, roman]))

/** One spelling for each sound: lower case, ṃ for ṁ, e and o without bars, a plain apostrophe. */
export function normaliseRoman(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/ṁ/g, 'ṃ')
    .replace(/ē/g, 'e')
    .replace(/ō/g, 'o')
    .replace(/r̥/g, 'ṛ')
    .replace(/l̥/g, 'ḷ')
    .replace(/[’‘ʼ]/g, "'")
}

const ROMAN_TOKEN = new RegExp(
  [
    '(?<other>m̐|\\|\\||[ṃḥ\'|0-9])',
    `(?<consonant>${CONSONANTS.map(([roman]) => roman).join('|')})`,
    '(?<dotted>[ïü])',
    `(?<vowel>${VOWELS.map(([roman]) => roman).join('|')})`,
  ].join('|') + '|(?<rest>[^])',
  'gu',
)

/** Roman to Devanagari. Anything that is not Sanskrit in Roman letters is left as it is. */
export function toDevanagari(roman: string): string {
  let out = ''
  let open = false // the last letter was a consonant still waiting for its vowel
  const text = normaliseRoman(roman).replace(/(?<![\p{L}\p{M}'])oṃ(?![\p{L}\p{M}'])/gu, 'ॐ')
  for (const { groups } of text.matchAll(ROMAN_TOKEN)) {
    const { other, consonant, dotted, rest } = groups!
    const vowel = groups!.vowel ?? (dotted && (dotted === 'ï' ? 'i' : 'u'))
    if (vowel) {
      out += (open ? signOf : letterOf).get(vowel)!
      open = false
      continue
    }
    if (open) out += VIRAMA
    open = Boolean(consonant)
    out += consonant ? consonantOf.get(consonant)! : other ? otherOf.get(other)! : rest
  }
  return open ? out + VIRAMA : out
}

/** Devanagari to Roman. */
export function toRoman(devanagari: string): string {
  let out = ''
  let open = false
  for (const letter of devanagari.normalize('NFC').replace(/[\u200c\u200d]/g, '')) {
    if (letter === VIRAMA) {
      open = false
      continue
    }
    const sign = romanOfSign.get(letter)
    if (sign) {
      out += sign
      open = false
      continue
    }
    if (open) out += 'a'
    open = false
    if (letter === 'ॐ') {
      out += 'oṃ'
      continue
    }
    const roman = romanOf.get(letter)
    if (out.endsWith('a') && (letter === 'इ' || letter === 'उ')) out += letter === 'इ' ? 'ï' : 'ü'
    else out += roman ?? letter
    open = consonantOf.has(roman ?? '')
  }
  return open ? out + 'a' : out
}

/** What goes wrong when a Roman line is turned into Devanagari and back, or null if nothing does. */
export function roundTripProblem(roman: string): string | null {
  const start = normaliseRoman(roman)
  const devanagari = toDevanagari(roman)
  const stray = devanagari.match(/[\p{Script=Latin}\p{Script=Inherited}]/u)
  if (stray) return `"${stray[0]}" is not a letter used for Sanskrit in "${roman}"`
  const back = toRoman(devanagari)
  return back === start ? null : `"${roman}" becomes ${devanagari}, which reads back as "${back}"`
}

/** A line of the text as the reader wants to see it. */
export function display(roman: string, script: Script, longEO = false): string {
  if (script === 'devanagari') return toDevanagari(roman)
  const text = roman.normalize('NFC').replace(/'/g, '’')
  return longEO ? text.replace(/[eoEO]/g, (letter) => ({ e: 'ē', o: 'ō', E: 'Ē', O: 'Ō' })[letter]!) : text
}
