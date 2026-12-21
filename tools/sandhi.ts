// Joins Sanskrit words by the regular sound changes, so that a split can be checked by putting it back together.
// It covers what the published verses need, and throws when it meets a case it does not know.
import { isConsonant, isVowel, toSounds } from '../app/lib/sanskrit.ts'

export interface Join {
  text: string
  /** What changed, in plain words, or null when the sounds simply meet. */
  change: string | null
}

const LONG: Record<string, string> = { a: 'ā', ā: 'ā', i: 'ī', ī: 'ī', u: 'ū', ū: 'ū' }
const VOICED: Record<string, string> = { k: 'g', ṭ: 'ḍ', t: 'd', p: 'b' }
const PLAIN: Record<string, string> = { bh: 'b', dh: 'd', gh: 'g' }
const HARD = new Set('k kh c ch ṭ ṭh t th p ph ś ṣ s'.split(' '))
const NASAL = new Set('ṅ ñ ṇ n m'.split(' '))

// Pairs that the text joins in its own way: [first, second, joined, what happens].
const IRREGULAR = [['nyagrodhaḥ', 'udumbaraḥ', 'nyagrodhodumbaraḥ', 'aḥ + u becomes o here, against the usual rule']] as const

const isSoft = (sound: string) => isVowel(sound) || (isConsonant(sound) && !HARD.has(sound))

function joinVowels(a: string, b: string): string {
  if (LONG[a] && LONG[a] === LONG[b]) return LONG[a]
  if (a === 'a' || a === 'ā') {
    const merged = { i: 'e', ī: 'e', u: 'o', ū: 'o', ṛ: 'ar', e: 'ai', ai: 'ai', o: 'au', au: 'au' }[b]
    if (merged) return merged
  }
  const glide = { i: 'y', ī: 'y', u: 'v', ū: 'v', ṛ: 'r' }[a]
  if (glide) return glide + b
  throw new Error(`No rule for ${a} + ${b}`)
}

export function join(first: string, second: string): Join {
  const a = toSounds(first)
  const b = toSounds(second)
  const last = a.at(-1)!
  const before = a.at(-2)
  const next = b[0]!
  const make = (end: string, start: string, change: string | null): Join => ({
    text: a.slice(0, end === last ? undefined : -1).join('') + (end === last ? '' : end) + start + b.slice(1).join(''),
    change,
  })
  const same = make(last, next, null)

  for (const [one, two, joined, change] of IRREGULAR)
    if (first.endsWith(one) && second === two) return { text: first.slice(0, -one.length) + joined, change }

  if (isVowel(last)) {
    if (next === 'ch' && !'āīūeo'.includes(last)) return make(last, 'cch', 'ch after a short vowel becomes cch')
    if (!isVowel(next)) return same
    const merged = joinVowels(last, next)
    return make(merged, '', `${last} + ${next} becomes ${merged}`)
  }

  if (last === 'ḥ') {
    if (first === 'saḥ' && isConsonant(next)) return { text: `sa${second}`, change: 'saḥ loses its ḥ before a consonant' }
    if (HARD.has(next)) {
      const hiss = next === 't' || next === 'th' ? 's' : next === 'c' || next === 'ch' ? 'ś' : null
      return hiss ? make(hiss, next, `ḥ before ${next} becomes ${hiss}`) : same
    }
    const stem = a.slice(0, -2).join('')
    const rest = b.slice(1).join('')
    if (before === 'a') {
      if (next === 'a') return { text: `${stem}o’${rest}`, change: 'aḥ + a becomes o, and the a falls silent' }
      if (isVowel(next)) return { text: `${stem}a${next}${rest}`, change: `ḥ drops before ${next}` }
      return { text: `${stem}o${next}${rest}`, change: `aḥ before ${next} becomes o` }
    }
    if (before === 'ā') return make('', next, `ḥ drops before ${next}`)
    if (next === 'r') throw new Error(`No rule for ${first} + ${second}`)
    return make('r', next, `ḥ before ${next} becomes r`)
  }

  if (last === 'm') return isVowel(next) ? same : make('ṃ', next, `m before ${next} becomes ṃ`)

  if (last === 't') {
    if (NASAL.has(next)) return make('n', next, `t before ${next} becomes n`)
    if (next === 'c' || next === 'j' || next === 'l') return make(next, next, `t before ${next} becomes ${next}`)
    if (next === 'ś') return make('c', 'ch', 't + ś becomes cch')
    if (next === 'h') throw new Error(`No rule for ${first} + ${second}`)
  }
  const soft = VOICED[last]
  if (soft) return isSoft(next) ? make(soft, next, `${last} before ${next} becomes ${soft}`) : same
  const plain = PLAIN[last]
  if (plain && isConsonant(next)) return make(plain, next, `${last} before ${next} becomes ${plain}`)
  if (last === 'n' && (next === 'c' || next === 'ch' || next === 't')) throw new Error(`No rule for ${first} + ${second}`)
  return same
}

// Changes that belong to one compound and not to every meeting of the same sounds.
const SPECIAL: Record<string, Join> = {
  'parame sthī': { text: 'parameṣṭhī', change: 's after e becomes ṣ, and the th after it becomes ṭh' },
  'su senaḥ': { text: 'suṣeṇaḥ', change: 's after u becomes ṣ, and the n after it becomes ṇ' },
  'para ayanam': { text: 'parāyaṇam', change: 'a + a becomes ā, and the r turns n into ṇ' },
  'vācaḥ patiḥ': { text: 'vācaspatiḥ', change: 'ḥ before p becomes s in this title' },
}

/** Joins several parts and lists every change. */
export function joinAll(parts: string[]): { text: string; changes: string[] } {
  let text = parts[0]!
  const changes: string[] = []
  for (const [i, part] of parts.slice(1).entries()) {
    const previous = parts[i]!
    const special = SPECIAL[`${previous} ${part}`]
    const joined = special ? { ...special, text: text.slice(0, -previous.length) + special.text } : join(text, part)
    text = joined.text
    if (joined.change) changes.push(joined.change)
  }
  return { text, changes }
}

/**
 * Removes spaces and hyphens, and treats ṃ and a nasal of the same class as one spelling. The mark in damayitā’damaḥ
 * is dropped too: after ā it only shows which vowels merged.
 */
export const comparable = (text: string): string =>
  text.replace(/[\s-]|(?<=ā)’/g, '').replace(/ṅ(?=[kg])|ñ(?=[cj])|ṇ(?=[ṭḍ])|n(?=[td])|m(?=[pb])/g, 'ṃ')
