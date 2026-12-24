/** Writes Roman text in the Indian scripts, and reads them back. The choices made for each script are in docs/scripts.md. */
import { plainNasal, settleTones } from './tones.ts'
import { isConsonant, isVowel, toDevanagari, toRoman, toSounds } from './sanskrit.ts'

/**
 * In the order of the languages in app/meanings/languages.ts, because the two lists stand one above the other.
 * `lang` tells browsers and screen readers that this is Sanskrit in that script.
 */
export const scripts = {
  roman: { name: 'Roman', own: '', lang: 'sa-Latn' },
  devanagari: { name: 'Devanagari', own: 'देवनागरी', lang: 'sa' },
  odia: { name: 'Odia', own: 'ଓଡ଼ିଆ', lang: 'sa-Orya' },
  bengali: { name: 'Bengali', own: 'বাংলা', lang: 'sa-Beng' },
  gujarati: { name: 'Gujarati', own: 'ગુજરાતી', lang: 'sa-Gujr' },
  kannada: { name: 'Kannada', own: 'ಕನ್ನಡ', lang: 'sa-Knda' },
  malayalam: { name: 'Malayalam', own: 'മലയാളം', lang: 'sa-Mlym' },
  tamil: { name: 'Tamil', own: 'தமிழ்', lang: 'sa-Taml' },
  telugu: { name: 'Telugu', own: 'తెలుగు', lang: 'sa-Telu' },
} as const

export type Script = keyof typeof scripts

/** Where each script starts in Unicode. Within these blocks, a letter sits at the same distance as in Devanagari. */
const BLOCKS = { bengali: 0x980, gujarati: 0xa80, odia: 0xb00, telugu: 0xc00, kannada: 0xc80, malayalam: 0xd00 }
const DEVANAGARI = 0x900
type Block = keyof typeof BLOCKS

const move = (text: string, from: number, to: number): string =>
  text.replace(/[^।॥\u0951\u0952]/gu, (letter) => {
    const place = letter.codePointAt(0)! - from
    return place >= 0 && place < 0x80 ? String.fromCodePoint(to + place) : letter
  })

/** A y between vowels has a letter of its own in Bengali and Odia. A hyphen we added does not count as a gap. */
const Y_AFTER_VOWEL = /(?<=[\u0905-\u0914\u0915-\u0939\u0960\u093e-\u094c\u0962][\u0951\u0952\u1cda]?-?)य(?!्)/g

/** Changes that a script needs before its letters are looked up. */
const ADJUST: Partial<Record<Block, (devanagari: string) => string>> = {
  bengali: (text) => text.replace(Y_AFTER_VOWEL, '\u095f').replace(/व/g, 'ब').replace(/ळ/g, 'ल'),
  odia: (text) =>
    text
      .replace(Y_AFTER_VOWEL, '\u095f')
      .replace(/(?<=[क-यल-ह]्)य/g, '\u095f')
      .replace(/(?<![क-यल-ह]्)व/g, 'ब'),
}

/** Changes that a script needs afterwards, where it has a letter that Devanagari lacks. */
const FINISH: Partial<Record<Block, (text: string) => string>> = {
  bengali: (text) => text.replace(/ত্(?![তথনমবযর])/g, 'ৎ'),
  odia: (text) => text.replace(/ଵ/g, 'ୱ'),
  malayalam: (text) => text.replace(/ര്(?!യ)/g, 'ർ').replace(/ന്(?!\p{L})/gu, 'ൻ'),
}

/** The sounds before which these scripts print a nasal as a dot, or small circle: గోవింద rather than గోవిన్ద. */
const everyRow = { ṅ: /^[kg]h?$/, ñ: /^[cj]h?$/, ṇ: /^[ṭḍ]h?$/, n: /^[td]h?$/, m: /^[pb]h?$/ }
const DOTTED: Partial<Record<Script, Partial<Record<string, RegExp>>>> = {
  telugu: everyRow,
  kannada: everyRow,
  malayalam: { ṅ: /^(kh|gh?)$/, m: /^bh?$/ }, // the other pairs have joined letters
}

/** The sounds as the script writes them, one for each sound given. Hyphens may stand between them. */
export function respell(sounds: string[], script: Script): string[] {
  const dotted = DOTTED[script]
  if (!dotted) return sounds
  return sounds.map((sound, i) => {
    const next = sounds[i + 1] === '-' ? sounds[i + 2] : sounds[i + 1]
    return next && dotted[sound]?.test(next) ? 'ṃ' : sound
  })
}

const TAMIL_VOWELS: Record<string, [letter: string, sign: string]> = {
  a: ['அ', ''], ā: ['ஆ', 'ா'], i: ['இ', 'ி'], ī: ['ஈ', 'ீ'], u: ['உ', 'ு'], ū: ['ஊ', 'ூ'],
  ṛ: ['ருʼ', '்ருʼ'], ṝ: ['ரூʼ', '்ரூʼ'], ḷ: ['லுʼ', '்லுʼ'], e: ['ஏ', 'ே'], ai: ['ஐ', 'ை'], o: ['ஓ', 'ோ'], au: ['ஔ', 'ௌ'],
}
/** A raised number says which sound of its row is meant: k, kh, g and gh are க, க², க³ and க⁴. */
const TAMIL_CONSONANTS: Record<string, [letter: string, number: string]> = {
  k: ['க', ''], kh: ['க', '²'], g: ['க', '³'], gh: ['க', '⁴'], ṅ: ['ங', ''],
  c: ['ச', ''], ch: ['ச', '²'], j: ['ஜ', ''], jh: ['ஜ', '²'], ñ: ['ஞ', ''],
  ṭ: ['ட', ''], ṭh: ['ட', '²'], ḍ: ['ட', '³'], ḍh: ['ட', '⁴'], ṇ: ['ண', ''],
  t: ['த', ''], th: ['த', '²'], d: ['த', '³'], dh: ['த', '⁴'], n: ['ன', ''],
  p: ['ப', ''], ph: ['ப', '²'], b: ['ப', '³'], bh: ['ப', '⁴'], m: ['ம', ''],
  y: ['ய', ''], r: ['ர', ''], l: ['ல', ''], v: ['வ', ''], ś: ['ஶ', ''], ṣ: ['ஷ', ''], s: ['ஸ', ''], h: ['ஹ', ''], ḻ: ['ள', ''],
}
const TAMIL_MARKS: Record<string, string> = { ṃ: 'ம்ʼ', 'm̐': 'ம்ʼ', ḥ: '꞉', '’': 'ऽ' }
const PULLI = '்'

function toTamil(roman: string): string {
  const sounds = toSounds(roman)
  let out = ''
  for (let i = 0; i < sounds.length; i++) {
    const sound = sounds[i]!
    if (!isConsonant(sound)) {
      out += TAMIL_VOWELS[sound]?.[0] ?? TAMIL_MARKS[sound] ?? sound
      continue
    }
    const next = sounds[i + 1]
    const starts = i === 0 || sounds[i - 1] === ' '
    // Tamil has two letters for n. This one starts words and stands before t, th, d and dh.
    const [letter, number] = sound === 'n' && (starts || /^[td]h?$/.test(next ?? '')) ? ['ந', ''] : TAMIL_CONSONANTS[sound]!
    if (!isVowel(next)) out += letter + PULLI + number
    else {
      const sign = TAMIL_VOWELS[next!]![1]
      // The number follows the first letter's own sign, and ṛ is spelled as two letters.
      out += sign.startsWith(PULLI) ? letter + PULLI + number + sign.slice(1) : letter + sign + number
      i++
    }
  }
  return out
}

function convert(roman: string, script: Exclude<Script, 'roman'>): string {
  if (script === 'tamil') return settleTones(toTamil(plainNasal(roman)))
  if (script !== 'devanagari') roman = plainNasal(roman)
  const devanagari = toDevanagari(respell(toSounds(roman), script).join(''))
  if (script === 'devanagari') return settleTones(devanagari)
  const text = move(ADJUST[script]?.(devanagari) ?? devanagari, DEVANAGARI, BLOCKS[script])
  return settleTones(FINISH[script]?.(text) ?? text).normalize('NFC')
}

/**
 * Roman text in an Indian script. When a word is written piece by piece, `before` is the part that comes just before,
 * because a few letters depend on it.
 */
export function toScript(roman: string, script: Exclude<Script, 'roman'>, before = ''): string {
  const last = toSounds(before.replace(/-+$/, '')).at(-1)
  if (!last || last === ' ') return convert(roman, script)
  const lead = `${last}-`
  const text = convert(lead + roman, script)
  return text.slice(text.indexOf('-') + 1)
}

const TAMIL_ROWS: Record<string, string[]> = {
  க: ['k', 'kh', 'g', 'gh'], ச: ['c', 'ch', 'j', 'jh'], ஜ: ['j', 'jh', 'j', 'jh'], ட: ['ṭ', 'ṭh', 'ḍ', 'ḍh'], த: ['t', 'th', 'd', 'dh'], ப: ['p', 'ph', 'b', 'bh'],
}
const TAMIL_SOUNDS = new Map(Object.entries(TAMIL_CONSONANTS).filter(([, [, number]]) => !number).map(([roman, [letter]]) => [letter, roman]))
const TAMIL_SIGNS = new Map(Object.entries(TAMIL_VOWELS).map(([roman, [, sign]]) => [sign, roman]))
const TAMIL_LETTERS = new Map(Object.entries(TAMIL_VOWELS).map(([roman, [letter]]) => [letter, roman]))

function fromTamil(text: string): string {
  return text
    .replace(/ெ/g, 'ே').replace(/ொ/g, 'ோ').replace(/எ/g, 'ஏ').replace(/ஒ/g, 'ஓ')
    .replace(/ம்ʼ/g, 'ṃ').replace(/[꞉ஃ]/g, 'ḥ').replace(/ऽ/g, '’')
    .replace(/([க-ஹ])([ா-்]?)([²³⁴]?)/gu, (_, letter: string, sign: string, number: string) => {
      const row = TAMIL_ROWS[letter]
      const sound = row ? row[number ? '²³⁴'.indexOf(number) + 1 : 0]! : letter === 'ந' ? 'n' : (TAMIL_SOUNDS.get(letter) ?? letter)
      return sound + (sign === PULLI ? '' : TAMIL_SIGNS.get(sign))
    })
    .replace(/[அ-ஔ]/g, (letter) => TAMIL_LETTERS.get(letter) ?? letter)
    .replace(/ruʼ/g, 'ṛ').replace(/rūʼ/g, 'ṝ').replace(/luʼ/g, 'ḷ')
}

/**
 * Indian scripts read back into Roman. Anything else is left alone, so it can take whatever a learner types.
 * Bengali and Odia print v and b with one letter, which comes back as b. A nasal printed as a dot comes back as ṃ. Tamil without raised numbers comes back as k, c, ṭ, t and p.
 */
export function fromIndianScript(text: string): string {
  let out = fromTamil(text.normalize('NFC'))
    .replace(/ৎ/g, 'ত্').replace(/ৰ/g, 'র').replace(/[ৱଵୱ]/g, 'ଵ')
    .replace(/ർ/g, 'ര്').replace(/ൻ/g, 'ന്').replace(/ൺ/g, 'ണ്').replace(/ൽ/g, 'ല്').replace(/ൗ/g, 'ൌ')
  for (const block of Object.values(BLOCKS)) out = move(out, block, DEVANAGARI)
  return toRoman(
    out
      .normalize('NFD').replace(/\u093c/g, '') // the dot below that some letters carry
      .replace(/ऎ/g, 'ए').replace(/ऒ/g, 'ओ').replace(/ॆ/g, 'े').replace(/ॊ/g, 'ो')
      .normalize('NFC'),
  )
}
