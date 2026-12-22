import { isConsonant, isVowel, toSounds } from '../lib/sanskrit'

/** Vowels that are held for two beats. */
const LONG = new Set(['ā', 'ī', 'ū', 'ṝ', 'e', 'ai', 'o', 'au'])

export interface Syllable {
  roman: string
  heavy: boolean
}

/** How many of several consonants between two vowels start the next syllable: "bhavat-pra", but "mṛt-yuḥ". */
function startOf(consonants: string[]): number {
  const [before, last] = consonants.slice(-2)
  const together = /^[yrlv]$/.test(last ?? '') || (before === 'k' && last === 'ṣ')
  return consonants.length > 2 && together ? 2 : 1
}

/**
 * Cuts a line into the syllables it is chanted in. A single consonant goes with the vowel after it. Of several, the last
 * goes with the next vowel and the first closes the syllable before, even across two words. A syllable is heavy when its
 * vowel is long or something closes it.
 */
export function syllablesOf(line: string): Syllable[] {
  const result: Syllable[] = []
  let waiting: string[] = [] // consonants since the last vowel

  const close = (sounds: string[]) => {
    const last = result.at(-1)
    if (!last || sounds.length === 0) return
    last.roman += sounds.join('')
    last.heavy = true
  }

  for (const sound of toSounds(line)) {
    if (isVowel(sound)) {
      const start = result.length === 0 ? waiting : waiting.splice(-startOf(waiting))
      if (result.length > 0) close(waiting)
      result.push({ roman: start.join('') + sound, heavy: LONG.has(sound) })
      waiting = []
    } else if (isConsonant(sound)) waiting.push(sound)
    else if (sound === 'ṃ' || sound === 'ḥ') close([sound])
    else if (sound === '’' && result.length > 0) result.at(-1)!.roman += sound // It has no sound of its own.
  }
  close(waiting)
  return result
}
