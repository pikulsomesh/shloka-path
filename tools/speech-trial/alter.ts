// Deliberate mistakes for the speech checking trial.
// A line is split into sounds. Each vowel is one syllable, numbered from 0, and
// every mistake records the syllables of the correct line that it damages.

export type MistakeType =
  | 'short-for-long'
  | 'long-for-short'
  | 'missing-visarga'
  | 'lost-aspiration'
  | 'sibilant-swap'
  | 'dropped-syllable'
  | 'swapped-syllables'

export const MISTAKE_TYPES: MistakeType[] = [
  'short-for-long',
  'long-for-short',
  'missing-visarga',
  'lost-aspiration',
  'sibilant-swap',
  'dropped-syllable',
  'swapped-syllables',
]

export interface Mistake {
  type: MistakeType
  /** Syllables of the correct line that are said wrongly. */
  syllables: number[]
  from: string
  to: string
}

/** A mistake together with the sounds it replaces: sounds[start, end) become `to`. */
export interface Candidate extends Mistake {
  start: number
  end: number
}

const VOWELS = ['ai', 'au', 'ā', 'ī', 'ū', 'ṝ', 'ṛ', 'ḷ', 'a', 'i', 'u', 'e', 'o']
const ASPIRATES = ['kh', 'gh', 'ch', 'jh', 'ṭh', 'ḍh', 'th', 'dh', 'ph', 'bh']
const LENGTHEN: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū' }
const SHORTEN: Record<string, string> = { ā: 'a', ī: 'i', ū: 'u' }

export const isVowel = (sound: string | undefined) => sound !== undefined && VOWELS.includes(sound)

const isConsonant = (sound: string | undefined) =>
  sound !== undefined && !isVowel(sound) && !['ṃ', 'ḥ', ' '].includes(sound)

export function toSounds(line: string): string[] {
  const text = line.normalize('NFC')
  const sounds: string[] = []
  for (let i = 0; i < text.length; ) {
    const pair = text.slice(i, i + 2)
    const sound = VOWELS.includes(pair) || ASPIRATES.includes(pair) ? pair : text[i]
    sounds.push(sound)
    i += sound.length
  }
  return sounds
}

/** Every single mistake that can be made in this line. */
export function candidates(line: string): Candidate[] {
  const s = toSounds(line)
  const total = s.filter(isVowel).length
  const found: Candidate[] = []
  let syllable = -1

  const add = (type: MistakeType, start: number, end: number, to: string, syllables: number[]) => {
    const from = s.slice(start, end).join('')
    if (from !== to) found.push({ type, start, end, from, to, syllables })
  }
  /** An open syllable of one consonant and one vowel, not touching a cluster. */
  const open = (at: number) => isConsonant(s[at]) && isVowel(s[at + 1]) && !isConsonant(s[at - 1])

  for (let i = 0; i < s.length; i++) {
    const sound = s[i]
    if (isVowel(sound)) {
      syllable++
      // A chanted quarter verse holds its last syllable, so length there proves nothing.
      const held = syllable === total - 1 || syllable === total / 2 - 1
      // The listening model tends to lose the first syllable, so no mistake is planted there.
      if (held || syllable === 0) continue
      if (SHORTEN[sound]) add('short-for-long', i, i + 1, SHORTEN[sound], [syllable])
      // Before a cluster the syllable is long already, so only plain short syllables count.
      if (LENGTHEN[sound] && isConsonant(s[i + 1]) && isVowel(s[i + 2]))
        add('long-for-short', i, i + 1, LENGTHEN[sound], [syllable])
      continue
    }
    if (sound === 'ḥ') add('missing-visarga', i, i + 1, '', [syllable])

    // Only a consonant alone before a vowel belongs to one syllable beyond doubt.
    if (!open(i) || syllable < 0) continue
    const own = syllable + 1
    if (ASPIRATES.includes(sound)) add('lost-aspiration', i, i + 1, sound[0], [own])
    if (sound === 'ś' || sound === 'ṣ') add('sibilant-swap', i, i + 1, 's', [own])

    if (own >= total - 1) continue
    const next = i + 2
    if (open(next)) {
      // Inside a word on both sides, so that what is left can still be said.
      if (isVowel(s[i - 1])) add('dropped-syllable', i, next, '', [own])
      if (own + 1 < total - 1)
        add('swapped-syllables', i, next + 2, s[next] + s[next + 1] + sound + s[i + 1], [own, own + 1])
    }
  }
  return found
}

export function applyMistakes(line: string, mistakes: Candidate[]): string {
  const sounds = toSounds(line)
  for (const m of [...mistakes].sort((a, b) => b.start - a.start)) {
    sounds.splice(m.start, m.end - m.start, m.to)
  }
  return sounds.join('')
}
