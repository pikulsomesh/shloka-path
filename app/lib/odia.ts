/**
 * Books in the Odia language are kept in Odia letters, as their source prints them, and are never rebuilt from Roman:
 * ଯ and ୟ, ଲ and ଳ, ଡ and ଡ଼, and a nasal written as ଂ or joined to the next letter would all be lost.
 * These functions show a line to somebody who reads other letters. Roman follows ISO 15919, except that e and o are plain
 * and ୱ is v. It differs from the app's Sanskrit spelling: ṛ is ଡ଼ here, and ଋ is r̥.
 */
const VOWELS: Record<string, [letter: string, sign: string]> = {
  a: ['ଅ', ''], ā: ['ଆ', 'ା'], i: ['ଇ', 'ି'], ī: ['ଈ', 'ୀ'], u: ['ଉ', 'ୁ'], ū: ['ଊ', 'ୂ'], 'r̥': ['ଋ', 'ୃ'], 'r̥̄': ['ୠ', 'ୄ'],
  'l̥': ['ଌ', 'ୢ'], e: ['ଏ', 'େ'], ai: ['ଐ', 'ୈ'], o: ['ଓ', 'ୋ'], au: ['ଔ', 'ୌ'],
}
const CONSONANTS: Record<string, string> = {
  କ: 'k', ଖ: 'kh', ଗ: 'g', ଘ: 'gh', ଙ: 'ṅ', ଚ: 'c', ଛ: 'ch', ଜ: 'j', ଝ: 'jh', ଞ: 'ñ', ଟ: 'ṭ', ଠ: 'ṭh', ଡ: 'ḍ', ଢ: 'ḍh', ଣ: 'ṇ',
  ତ: 't', ଥ: 'th', ଦ: 'd', ଧ: 'dh', ନ: 'n', ପ: 'p', ଫ: 'ph', ବ: 'b', ଭ: 'bh', ମ: 'm', ଯ: 'y', ୟ: 'ẏ', ର: 'r', ଲ: 'l', ଳ: 'ḷ',
  ଵ: 'v', ୱ: 'v', ଶ: 'ś', ଷ: 'ṣ', ସ: 's', ହ: 'h',
}
const MARKS: Record<string, string> = { 'ଂ': 'ṁ', 'ଃ': 'ḥ', 'ଁ': 'm̐', ଽ: '’' }
const NUKTA = '଼'
const HALANT = '୍'

const LETTERS = new Map(Object.entries(VOWELS).map(([roman, [letter]]) => [letter, roman]))
const SIGNS = new Map(Object.entries(VOWELS).filter(([, [, sign]]) => sign).map(([roman, [, sign]]) => [sign, roman]))

/** Joins split vowel signs, keeps ଡ଼ and ଢ଼ as letter and dot, and drops invisible joiners that change nothing. */
export const tidyOdia = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/(?<!୍)[\u200c\u200d]|[\u200b\ufeff\u2060]/g, '')
    .replace(/[ \t\u00a0]+/g, ' ')

export function odiaToRoman(text: string): string {
  const letters = [...tidyOdia(text)].filter((letter) => letter !== '\u200c' && letter !== '\u200d')
  let out = ''
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i]!
    let consonant = CONSONANTS[letter]
    if (!consonant) {
      const digit = letter.charCodeAt(0) - 0xb66
      const vowel = LETTERS.get(letter)
      // Two vowels side by side would read as one, so ଅଇ is aï and not ai.
      const apart = (letter === 'ଇ' || letter === 'ଉ') && /a$/.test(out)
      out += apart ? (letter === 'ଇ' ? 'ï' : 'ü') : (vowel ?? MARKS[letter] ?? (digit >= 0 && digit <= 9 ? digit : letter))
      continue
    }
    if (letters[i + 1] === NUKTA) {
      consonant = consonant === 'ḍ' ? 'ṛ' : consonant === 'ḍh' ? 'ṛh' : consonant
      i++
    }
    const next = letters[i + 1] ?? ''
    if (next === HALANT || SIGNS.has(next)) i++
    out += consonant + (next === HALANT ? '' : (SIGNS.get(next) ?? 'a'))
  }
  return out
}

/** ଯ and ୟ are both य, because ଯ is mostly said as j in Odia and Devanagari has no letter for that. */
export const odiaToDevanagari = (text: string): string =>
  tidyOdia(text)
    .replace(/ୟ/g, 'ଯ')
    .replace(/ୱ/g, 'ଵ')
    .replace(/[\u0b01-\u0b6f]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0xb00 + 0x900))
