/** Sounds, syllables and scripts. Roman text is in IAST, with plain e and o. */

const VOWELS: Record<string, [letter: string, sign: string]> = {
  a: ['अ', ''], ā: ['आ', 'ा'], i: ['इ', 'ि'], ī: ['ई', 'ी'], u: ['उ', 'ु'], ū: ['ऊ', 'ू'],
  ṛ: ['ऋ', 'ृ'], ṝ: ['ॠ', 'ॄ'], ḷ: ['ऌ', 'ॢ'], e: ['ए', 'े'], ai: ['ऐ', 'ै'], o: ['ओ', 'ो'], au: ['औ', 'ौ'],
}
const CONSONANTS: Record<string, string> = {
  k: 'क', kh: 'ख', g: 'ग', gh: 'घ', ṅ: 'ङ', c: 'च', ch: 'छ', j: 'ज', jh: 'झ', ñ: 'ञ',
  ṭ: 'ट', ṭh: 'ठ', ḍ: 'ड', ḍh: 'ढ', ṇ: 'ण', t: 'त', th: 'थ', d: 'द', dh: 'ध', n: 'न',
  p: 'प', ph: 'फ', b: 'ब', bh: 'भ', m: 'म', y: 'य', r: 'र', l: 'ल', v: 'व', ś: 'श', ṣ: 'ष', s: 'स', h: 'ह', ḻ: 'ळ',
}
const MARKS: Record<string, string> = { ṃ: 'ं', ḥ: 'ः', 'm̐': 'ँ', '’': 'ऽ' }
const VIRAMA = '्'

export const isVowel = (sound: string | undefined): boolean => sound !== undefined && sound in VOWELS
export const isConsonant = (sound: string | undefined): boolean => sound !== undefined && sound in CONSONANTS

/** Every sound is written with one or two characters. */
const SOUNDS = new Set([VOWELS, CONSONANTS, MARKS].flatMap(Object.keys))

/** Splits Roman text into sounds. Spaces, hyphens and unknown characters come back as they are. */
export function toSounds(text: string): string[] {
  const sounds: string[] = []
  for (let i = 0; i < text.length; ) {
    const sound = SOUNDS.has(text.slice(i, i + 2)) ? text.slice(i, i + 2) : text[i]!
    sounds.push(sound)
    i += sound.length
  }
  return sounds
}

export const countSyllables = (text: string): number => toSounds(text).filter(isVowel).length

export function toDevanagari(roman: string): string {
  let out = ''
  let bare = false // the last sound was a consonant that has no vowel yet
  for (const sound of toSounds(roman)) {
    if (isVowel(sound)) {
      out += VOWELS[sound]![bare ? 1 : 0]
      bare = false
      continue
    }
    if (bare) out += VIRAMA
    bare = isConsonant(sound)
    out += CONSONANTS[sound] ?? MARKS[sound] ?? sound
  }
  return bare ? out + VIRAMA : out
}

const FROM_LETTER = new Map([
  ...Object.entries(VOWELS).map(([roman, [letter]]) => [letter, roman] as const),
  ...Object.entries(MARKS).map(([roman, letter]) => [letter, roman] as const),
])
const FROM_SIGN = new Map(Object.entries(VOWELS).map(([roman, [, sign]]) => [sign, roman]))
const FROM_CONSONANT = new Map(Object.entries(CONSONANTS).map(([roman, letter]) => [letter, roman]))

export function toRoman(devanagari: string): string {
  let out = ''
  const letters = [...devanagari]
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i]!
    const consonant = FROM_CONSONANT.get(letter)
    if (consonant === undefined) {
      out += FROM_LETTER.get(letter) ?? letter
      continue
    }
    const next = letters[i + 1] ?? ''
    const vowel = next && FROM_SIGN.get(next)
    if (next === VIRAMA) i++
    else if (vowel) i++
    out += consonant + (next === VIRAMA ? '' : vowel || 'a')
  }
  return out
}

/** The spelling used in the Prapatti PDF, where e and o carry a line because they are always long. */
export const withLongMarks = (roman: string): string =>
  toSounds(roman).map((s) => (s === 'e' ? 'ē' : s === 'o' ? 'ō' : s)).join('')

// Consonant groups that can start a Sanskrit word, so a piece may start with them too.
const STARTS = new Set(
  `kr kl kv kṣ khy chr gr gl gn cy jñ jv jy ty tr tv ts dy dr dv dhy dhr dhv ny nr nṛ py pr pl ps br bhr bhy my mr ml
   vy vr śy śr śl śv śm śn śc ṣṭ ṣṭh sk skh st sth sn sp sph sm sy sr sv hy hr hl hv hn str stry sty tvy kṣm kṣv`
    .split(/\s+/),
)

/** Says what is wrong with splitting a word into these pieces, or returns null when every piece can be chanted. */
export function pieceProblem(pieces: string[]): string | null {
  for (const [i, piece] of pieces.entries()) {
    const sounds = toSounds(piece).filter((s) => s !== '’')
    if (!sounds.some(isVowel)) return `"${piece}" has no vowel`
    if (i === 0) continue
    const before = toSounds(pieces[i - 1]!)
    const start = sounds.slice(0, sounds.findIndex(isVowel))
    if (start.length === 0 && !isVowel(before.at(-1))) return `"${piece}" takes the vowel away from "${pieces[i - 1]}"`
    if (start.some((s) => !isConsonant(s))) return `"${piece}" cannot start a syllable`
    if (start.length > 1 && !STARTS.has(start.join(''))) return `"${piece}" starts with a group that belongs to two syllables`
  }
  return null
}
