// Adapted from sanskrit-tts-web, copyright (c) 2026 Hemanth HM, MIT licence. Full text in LICENSE-sanskrit-tts-web.txt.
// Writes a line the way the voice was taught to read: in Kannada letters, with the sound changes a reciter makes.
import { countSyllables, isConsonant, isVowel, toDevanagari, toSounds } from '../lib/sanskrit.ts'

const LONGER: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', ṛ: 'ṝ' }
/** After a short vowel a breath at the end sounds like a faint echo of the vowel. */
const ECHO = new Set(['a', 'i', 'u', 'ṛ'])
const VOICED = new Set(['g', 'gh', 'j', 'jh', 'ḍ', 'ḍh', 'd', 'dh', 'b', 'bh', 'ñ', 'ṇ', 'n', 'm', 'y', 'r', 'l', 'v', 'h'])
const HISS: Record<string, string> = { c: 'ś', ch: 'ś', ṭ: 'ṣ', ṭh: 'ṣ', t: 's', th: 's' }
const NASALS: [string, RegExp][] = [['ṅ', /^([kg]h?|ṅ)$/], ['ñ', /^([cj]h?|ñ)$/], ['ṇ', /^([ṭḍ]h?|ṇ)$/], ['n', /^([td]h?|n)$/]]

/** Only the sounds: no numbers, daṇḍas, hyphens or other marks. */
export const plainLine = (printed: string): string => printed.normalize('NFC').toLowerCase().replace(/['‘]/g, '’').replace(/m̐/g, 'ṃ').replace(/[^\p{L}’\s]/gu, '').replace(/\s+/g, ' ').trim()

/** What becomes of a breath (ḥ) before the next word. */
function joinWords(words: string[][]): string[][] {
  const out = words.map((word) => [...word])
  for (const [i, word] of out.entries()) {
    const next = out[i + 1]
    const vowel = word.at(-2)
    if (word.at(-1) !== 'ḥ' || !next || !isVowel(vowel)) continue
    const first = next[0]!
    const whole = words[i]!.join('')
    const cut = (...end: string[]) => word.splice(-2, 2, ...end)
    if (first === 'r') cut(LONGER[vowel!] ?? vowel!)
    else if ((whole === 'saḥ' || whole === 'eṣaḥ') && first !== 'a') cut(vowel!)
    else if (!isVowel(first) && !VOICED.has(first)) continue
    else if (vowel === 'a' && first === 'a') {
      cut('o')
      next[0] = '’'
    } else if (vowel === 'a') cut(isVowel(first) ? 'a' : 'o')
    else if (vowel === 'ā') cut('ā')
    else cut(vowel!, 'r')
  }
  return out
}

/** The sounds of one line as a reciter joins them. A space stays a space. */
export function soundsToSay(printed: string): string[] {
  const words = joinWords(plainLine(printed).split(' ').map(toSounds))
  const said = words.flatMap((word, i) => (i ? [' ', ...word] : word)).flatMap((sound) => (sound === 'ṝ' ? ['r', 'ū'] : [sound]))
  const out: string[] = []
  for (let i = 0; i < said.length; i++) {
    const sound = said[i]!
    let to = i + 1
    while (said[to] === ' ') to++
    const next = said[to]
    if (sound === 'ḥ' && next && HISS[next]) {
      out.push(HISS[next])
      i = to - 1 // The two words are said as one.
    } else if (sound === 'ḥ' && (!next || (next === 'k' && said[to + 1] === 'ṣ')) && ECHO.has(out.at(-1)!)) out.push('h', out.at(-1)!)
    else if (sound === 'ṃ') out.push(next ? (NASALS.find(([, row]) => row.test(next))?.[0] ?? 'm') : 'm')
    else if (sound === 'h' && (next === 'ṇ' || next === 'n') && to === i + 1) {
      out.push(next, 'h')
      i++
    } else if (sound === 'ḷ') out.push('l', 'ṛ')
    else out.push(sound)
  }
  return out
}

const KANNADA = 0x0c80 - 0x0900

export const toVoice = (printed: string): string =>
  toDevanagari(soundsToSay(printed).join('')).replace(/[\u0900-\u097f]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) + KANNADA))

export const endsBare = (printed: string): boolean => isConsonant(toSounds(plainLine(printed)).at(-1))
export const startsWithHiss = (printed: string): boolean => /^[śṣsh]/.test(plainLine(printed))

/**
 * Cuts a line that is too long to be made in one go, between words and as evenly as possible.
 * Half of a line is where its two quarters meet, if a word ends there.
 */
export function divide(printed: string, most: number): string[] {
  const line = plainLine(printed)
  const all = countSyllables(line)
  const words = line.split(' ')
  if (all <= most || words.length < 2) return [line]
  let best = 1
  let least = Infinity
  let heard = 0
  for (let i = 1; i < words.length; i++) {
    heard += countSyllables(words[i - 1]!)
    const away = Math.abs(all / 2 - heard)
    if (away < least) [best, least] = [i, away]
  }
  // A quarter is never cut far from its end, because it would sound like a mistake. Long prose has no quarters.
  if (least > 2 && all <= 2 * most) return [line]
  return [...divide(words.slice(0, best).join(' '), most), ...divide(words.slice(best).join(' '), most)]
}

const BY_METRE: Record<string, string> = {
  anushtubh: 'anuṣṭubh', trishtubh: 'upajāti', indravajra: 'indravajrā', upajati: 'upajāti', shalini: 'śālinī', rathoddhata: 'rathoddhatā',
  vamshastha: 'vaṃśastha', indravamsha: 'indravaṃśā', bhujangaprayata: 'bhujaṅgaprayāta', drutavilambita: 'drutavilambita',
  vasantatilaka: 'vasantatilakā', malini: 'mālinī', shardulavikridita: 'śārdūlavikrīḍita', sragdhara: 'sragdharā', prose: 'gadya',
}
const BY_LENGTH: Record<number, string> = {
  8: 'anuṣṭubh', 11: 'upajāti', 12: 'vaṃśastha', 14: 'vasantatilakā', 15: 'mālinī', 19: 'śārdūlavikrīḍita', 21: 'sragdharā',
}

const QUARTERS = new Map(Object.entries(BY_LENGTH).map(([quarter, melody]) => [melody, Number(quarter)]))
/** Syllables in a quarter of a verse that is sung to this melody. */
export const quarterOf = (melody: string): number => QUARTERS.get(melody) ?? (melody === 'gadya' ? 14 : 12)

/** The recording whose melody the voice follows. Vāgdhenu itself uses vasantatilakā for a metre that it has no recording of. */
export function melodyFor(metre: string | undefined, lines: string[]): string {
  if (metre && BY_METRE[metre]) return BY_METRE[metre]
  if (metre && metre !== 'unknown') return 'vasantatilakā'
  const lengths = lines.map((line) => countSyllables(line))
  for (const [quarter, melody] of Object.entries(BY_LENGTH)) {
    if (lengths.every((length) => length === Number(quarter) || length === 2 * Number(quarter))) return melody
  }
  // One line with a syllable too many does not make a verse prose.
  const usual = lengths.filter((length) => length === 16).length
  return usual * 2 >= lengths.length ? 'anuṣṭubh' : 'gadya'
}

/** Whether two syllables come three times or more in a row, as in "jaya jaya jaya". The voice has a recording of its own for that. */
export function chimes(printed: string): boolean {
  const syllables = plainLine(printed).replace(/\s/g, '').match(/[^aāiīuūṛṝḷeo]*(?:ai|au|[aāiīuūṛṝḷeo])/g) ?? []
  return syllables.some((one, i) => {
    const two = syllables[i + 1]
    return one !== two && one === syllables[i + 2] && two === syllables[i + 3] && one === syllables[i + 4] && two === syllables[i + 5]
  })
}
