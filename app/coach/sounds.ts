// Turns text into the sounds a listener would hear. No browser features, so Node can import this file directly.
import { isConsonant, isVowel, toRoman, toSounds } from '../lib/sanskrit.ts'

export interface Sound {
  /** The sound, after spellings that are said alike have been made equal. */
  sound: string
  /** The letters as they were written. */
  written: string
  /** Written double beside another consonant (tattva, dharmma), where one and two sound alike. */
  doubled?: boolean
}

const VIRAMA = '्'
const CONSONANT_LETTERS = [...'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह']
const SIGNS = [...'ािीुूृॄॢेैोौ']
const LETTERS = [...'अआइईउऊऋॠऌएऐओऔ']

const consonants = new Map([...CONSONANT_LETTERS.map((c) => [c, toRoman(c).slice(0, -1)] as const), ['ळ', 'l'], ['ऩ', 'n'], ['ऱ', 'r'], ['ऴ', 'l']])
const signs = new Map([...SIGNS.map((s) => [s, toRoman('क' + s).slice(1)] as const), ['ॆ', 'e'], ['ॊ', 'o']])
const letters = new Map([...LETTERS.map((l) => [l, toRoman(l)] as const), ['ऎ', 'e'], ['ऒ', 'o'], ['ं', 'ṃ'], ['ँ', 'ṃ'], ['ः', 'ḥ']])

function fromDevanagari(text: string): string[] {
  const out: string[] = []
  const chars = [...text.normalize('NFC').replaceAll('ॐ', 'ओं')]
  for (let i = 0; i < chars.length; i++) {
    const consonant = consonants.get(chars[i]!)
    if (consonant) {
      out.push(consonant)
      const next = chars[i + 1] ?? ''
      if (next === VIRAMA) i++
      else if (signs.has(next)) out.push(signs.get(chars[++i]!)!)
      else out.push('a')
    } else if (letters.has(chars[i]!)) {
      out.push(letters.get(chars[i]!)!)
    }
    // Anything else cannot be said: spaces, avagraha, or a vowel sign with no consonant, which the model sometimes emits.
  }
  return out
}

function fromRoman(text: string): string[] {
  const plain = text
    .toLowerCase()
    .normalize('NFC')
    .replaceAll('m̐', 'ṃ')
    .replaceAll('ṁ', 'ṃ')
    .replaceAll('r̥', 'ṛ')
    .replaceAll('ē', 'e')
    .replaceAll('ō', 'o')
  // Word by word, so that "a i" is never read as "ai".
  return plain
    .split(/[^\p{L}\p{M}]+/u)
    .flatMap(toSounds)
    .filter((s) => isVowel(s) || isConsonant(s) || s === 'ṃ' || s === 'ḥ')
}

const ROWS = [
  ['ṅ', 'k', 'kh', 'g', 'gh'],
  ['ñ', 'c', 'ch', 'j', 'jh'],
  ['ṇ', 'ṭ', 'ṭh', 'ḍ', 'ḍh'],
  ['n', 't', 'th', 'd', 'dh'],
  ['m', 'p', 'ph', 'b', 'bh'],
] as const
const nasalFor = new Map(ROWS.flatMap(([nasal, ...stops]) => stops.map((stop) => [stop as string, nasal as string])))
const NASALS = new Set<string>(ROWS.map((row) => row[0]))
const SIBILANTS = new Set(['ś', 'ṣ', 's'])

/** The nasal or hiss that is actually said in front of the next sound. */
export function beforeNext(sound: string, next: string | undefined): string {
  const nasal = next === undefined ? undefined : nasalFor.get(next)
  if (sound === 'ṃ' || sound === 'm') {
    if (nasal && nasal !== 'm') return nasal
    if (next !== undefined && NASALS.has(next)) return sound === 'ṃ' ? next : 'm'
    return isVowel(next) ? 'm' : 'ṃ'
  }
  if (sound === 'n' && (nasal === 'ñ' || nasal === 'ṇ')) return nasal
  if (sound === 'n' && next === 'ś') return 'ñ'
  if (sound === 'ḥ' && next !== undefined && SIBILANTS.has(next)) return next
  return sound
}

/** Makes spellings that sound alike equal: saṃbhavo and sambhavo, duḥsvapna and dussvapna, tattva and tatva. */
export function settle(written: string[]): Sound[] {
  const said = written.map((s, i) => ({ sound: beforeNext(s, written[i + 1]), written: s }))
  const out: Sound[] = []
  for (let i = 0; i < said.length; i++) {
    const { sound, written: letters } = said[i]!
    const next = said[i + 1]
    const pair = next && (next.sound === sound || next.sound === sound + 'h')
    // "ch" between vowels is always long, whether it is written ch or cch.
    const long = sound === 'c' && next?.sound === 'ch'
    const crowded = isConsonant(sound) && pair && (out.at(-1)?.sound === 'r' || (next.sound === sound && isConsonant(said[i + 2]?.sound)))
    if (long || crowded) {
      out.push({ sound: next!.sound, written: letters + next!.written, doubled: true })
      i++
    } else {
      out.push({ sound, written: letters })
    }
  }
  return out
}

/** Reads a line in Roman letters or Devanagari. */
export const readSounds = (text: string): Sound[] => settle(/\p{Script=Devanagari}/u.test(text) ? fromDevanagari(text) : fromRoman(text))

/** Splits sounds into chanted syllables. Between two vowels, the first of several consonants closes the earlier syllable. */
export function syllables(sounds: Sound[]): { start: number; end: number }[] {
  const vowels = sounds.flatMap((s, i) => (isVowel(s.sound) ? [i] : []))
  let start = 0
  return vowels.map((vowel, n) => {
    const next = vowels[n + 1]
    let end = sounds.length
    if (next !== undefined) {
      end = vowel + 1
      while (sounds[end]!.sound === 'ṃ' || sounds[end]!.sound === 'ḥ') end++
      if (end === vowel + 1 && next - end > 1) end++
    }
    const syllable = { start, end }
    start = end
    return syllable
  })
}

const ECHO: Record<string, string> = { ā: 'a', ī: 'i', e: 'i', ai: 'i', ū: 'u', o: 'u', au: 'u' }

/** The faint vowel after a final ḥ: namaḥ is said "namaha", hariḥ "harihi". */
export const echoOf = (vowel: string): string => ECHO[vowel] ?? vowel

export const written = (sounds: Sound[]): string => sounds.map((s) => s.written).join('')
