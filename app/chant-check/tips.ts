// What to do about a syllable that came out differently. No browser features, so Node can test it.
import { isConsonant, isVowel, toSounds } from '../lib/sanskrit'

export type Tip =
  | 'missing' | 'hold' | 'short' | 'breath' | 'no-breath' | 'visarga' | 'nasal' | 'ending'
  | 'palatal' | 'curled-hiss' | 'plain-s' | 'curled' | 'dental' | 'other'

const LONG: Record<string, string> = { ā: 'a', ī: 'i', ū: 'u', ṝ: 'ṛ' }
const CURLED: Record<string, string> = { ṭ: 't', ṭh: 'th', ḍ: 'd', ḍh: 'dh', ṇ: 'n' }
const HISS: Record<string, Tip> = { ś: 'palatal', ṣ: 'curled-hiss', s: 'plain-s' }
const isNasal = (sound: string) => 'ṃṅñṇnm'.includes(sound)

/** What to say about one sound that was heard as another. */
function forSound(wanted: string, heard: string): Tip {
  if (LONG[wanted] === heard) return 'hold'
  if (LONG[heard] === wanted) return 'short'
  if (wanted === `${heard}h`) return 'breath'
  if (heard === `${wanted}h`) return 'no-breath'
  if (HISS[wanted] && HISS[heard]) return HISS[wanted]!
  if (CURLED[wanted] === heard) return 'curled'
  if (CURLED[heard] === wanted) return 'dental'
  return 'other'
}

/**
 * The advice for a syllable, from its letters and the letters that were heard. When more than one thing differs, no
 * single piece of advice would be right, so the answer is "other" and the page only says what it heard.
 */
export function tipFor(wanted: string, heard: string): Tip {
  if (!heard) return 'missing'
  const sounds = (text: string) => toSounds(text).filter((sound) => isVowel(sound) || isConsonant(sound) || sound === 'ṃ' || sound === 'ḥ')
  const a = sounds(wanted)
  const b = sounds(heard)
  if (a.length === b.length) {
    const other = a.flatMap((sound, i) => (sound === b[i] ? [] : [i]))
    return other.length === 1 ? forSound(a[other[0]!]!, b[other[0]!]!) : 'other'
  }
  // Everything but the last sound was heard.
  if (a.length === b.length + 1 && b.every((sound, i) => sound === a[i])) {
    const last = a.at(-1)!
    return last === 'ḥ' ? 'visarga' : isNasal(last) ? 'nasal' : isConsonant(last) ? 'ending' : 'other'
  }
  return 'other'
}
