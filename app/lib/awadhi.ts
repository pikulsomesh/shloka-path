/**
 * Writes Awadhi, the language of Tulsidas, in the reader's script. The books keep it in Devanagari, exactly as printed.
 * It has sounds and spellings that Sanskrit lacks, so the Sanskrit rules in sanskrit.ts would misread it: अउ is two
 * vowels, not औ, and ं is often a vowel said through the nose.
 */
import { toRoman } from './sanskrit.ts'
import { toScript, type Script } from './scripts.ts'

const NUKTA = '\u093c'
const VIRAMA = '\u094d'
const TILDE = '\u0303'
const CONSONANT = /[\u0915-\u0939]/
const SIGN = /[\u093e-\u094c]/

/** The nasal that belongs to each row of consonants, as in गंगा, gaṅgā. */
const ROWS: [RegExp, string][] = [[/[क-घ]/, 'ṅ'], [/[च-झ]/, 'ñ'], [/[ट-ढ]/, 'ṇ'], [/[त-ध]/, 'n'], [/[प-भ]/, 'm']]

/** One spelling for each letter: the dot is kept apart, so ड़ is always ड and a dot. */
const apart = (text: string) => text.normalize('NFD').replace(/ॆ/g, 'े').replace(/ॊ/g, 'ो')

/**
 * Roman spelling. ṙ is ड़, a tilde is a vowel said through the nose, and two dots keep a vowel apart from the one
 * before it: बंदउँ is bandaü̃, not "bandau".
 */
export function awadhiToRoman(devanagari: string): string {
  const letters = [...apart(devanagari)]
  let out = ''
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i]!
    if (CONSONANT.test(letter)) {
      const dotted = letters[i + 1] === NUKTA
      if (dotted) i++
      out += dotted && letter === 'ड' ? 'ṙ' : dotted && letter === 'ढ' ? 'ṙh' : toRoman(letter + VIRAMA)
      const next = letters[i + 1] ?? ''
      if (next === VIRAMA) i++
      else if (SIGN.test(next)) {
        out += toRoman(`क${next}`).slice(1)
        i++
      } else out += 'a'
    } else if (letter === 'इ' || letter === 'उ') {
      const own = letter === 'इ' ? 'i' : 'u'
      out += /a$/.test(out) ? (own === 'i' ? 'ï' : 'ü') : own
    } else if (letter === '\u0902' || letter === '\u0901') {
      const next = letters[i + 1] ?? ''
      const nasal = letter === '\u0902' && ROWS.find(([row]) => row.test(next))?.[1]
      out += nasal || (letter === '\u0902' && /[शषसह]/.test(next) ? 'ṃ' : TILDE)
    } else out += toRoman(letter)
  }
  return out.normalize('NFC')
}

/** Bengali and Odia have a dotted letter for ड़ and ढ़ too. */
const DOTTED: Partial<Record<Script, RegExp>> = { bengali: /[ডঢ]/g, odia: /[ଡଢ]/g }

function inScript(devanagari: string, script: Exclude<Script, 'roman' | 'devanagari'>): string {
  const text = apart(devanagari)
  let before = ''
  let out = ''
  // इ and उ after a short a are converted by themselves, so that they do not melt into ai and au.
  for (const piece of text.replaceAll(NUKTA, '').split(/(?<=[क-ह])(?=[इउ])|(?<=अ)(?=[इउ])/)) {
    const roman = toRoman(piece)
    out += toScript(roman, script, before)
    before = roman
  }
  const letters = DOTTED[script]
  if (!letters) return out
  const dots = [...text.matchAll(/[डढ](़?)/g)].map(([, dot]) => dot !== '')
  let n = 0
  return out.replace(letters, (letter) => letter + (dots[n++] ? (script === 'odia' ? '\u0b3c' : '\u09bc') : ''))
}

export const writeAwadhi = (line: string, script: Script): string =>
  script === 'devanagari' ? line : script === 'roman' ? awadhiToRoman(line) : inScript(line, script)
