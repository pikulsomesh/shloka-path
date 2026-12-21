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

/** Joins that follow no regular rule, written "end of the first|start of the second". */
const IRREGULAR: Record<string, { joined: string; change: string }> = {
  // vartata idam would be regular. The metre merges the vowels a second time.
  'vartate|idam': { joined: 'vartatedam', change: 'e + i becomes e (irregular)' },
  // The refrain pauses before om, so u does not become v.
  'bhirakṣatu|om': { joined: 'bhirakṣatuom', change: 'u stays before om, because of the pause' },
  // śiraūru would be regular.
  'śiras|ūru': { joined: 'śiroru', change: 'as + ū becomes o (irregular)' },
}
/** Words whose ḥ stands for an older r, which returns before a soft sound. */
const HIDDEN_R = /punaḥ$/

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

  for (const [pair, { joined, change }] of Object.entries(IRREGULAR)) {
    const [end, start] = pair.split('|') as [string, string]
    if (first.endsWith(end) && second.startsWith(start))
      return { text: first.slice(0, -end.length) + joined + second.slice(start.length), change }
  }

  if (isVowel(last)) {
    if (!isVowel(next)) return same
    if (last === 'e' && next !== 'a') return make('a', next, `e before ${next} becomes a`)
    if (last === 'au') return make('āv', next, `au before ${next} becomes āv`)
    const merged = joinVowels(last, next)
    return make(merged, '', `${last} + ${next} becomes ${merged}`)
  }

  if (last === 'ḥ') {
    if (HARD.has(next)) {
      const hiss = next === 't' || next === 'th' ? 's' : next === 'c' || next === 'ch' ? 'ś' : null
      return hiss ? make(hiss, next, `ḥ before ${next} becomes ${hiss}`) : same
    }
    const stem = a.slice(0, -2).join('')
    const rest = b.slice(1).join('')
    if (HIDDEN_R.test(first)) return make('r', next, `ḥ before ${next} becomes r`)
    if ((first === 'eṣaḥ' || first === 'saḥ') && isConsonant(next)) return make('', next, `ḥ drops before ${next}`)
    if (before === 'a') {
      if (next === 'a') return { text: `${stem}o’${rest}`, change: 'aḥ + a becomes o, and the a falls silent' }
      if (isVowel(next)) return { text: `${stem}a${next}${rest}`, change: `ḥ drops before ${next}` }
      return { text: `${stem}o${next}${rest}`, change: `aḥ before ${next} becomes o` }
    }
    if (before === 'ā') return make('', next, `ḥ drops before ${next}`)
    if (next === 'r') throw new Error(`No rule for ${first} + ${second}`)
    return make('r', next, `ḥ before ${next} becomes r`)
  }

  // Stems in -as, -us and -is inside a compound, such as tapas and dhanus, and r before a hiss, as in antar.
  if (last === 's' && isConsonant(next) && next !== 't' && next !== 'th') {
    if (isSoft(next) && before === 'a') return { text: a.slice(0, -2).join('') + 'o' + second, change: `as before ${next} becomes o` }
    if (isSoft(next)) return make('r', next, `s before ${next} becomes r`)
    if (next === 's') return make('ḥ', next, 's before s becomes ḥ')
    if (before !== 'a' && 'k kh p ph'.split(' ').includes(next)) return make('ṣ', next, `s before ${next} becomes ṣ`)
    throw new Error(`No rule for ${first} + ${second}`)
  }
  if (last === 'r' && next === 's') return make('ḥ', next, 'r before s becomes ḥ')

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
  if (last === 'n' && (next === 'c' || next === 'ch')) return make('ṃś', next, `n before ${next} becomes ṃś`)
  if (last === 'n' && next === 't') throw new Error(`No rule for ${first} + ${second}`)
  return same
}

/** Joins several parts and lists every change. */
export function joinAll(parts: string[]): { text: string; changes: string[] } {
  let text = parts[0]!
  const changes: string[] = []
  for (const part of parts.slice(1)) {
    const joined = join(text, part)
    text = joined.text
    if (joined.change) changes.push(joined.change)
  }
  return { text, changes }
}

/**
 * Removes spaces and hyphens, and treats ṃ and a nasal of the same class as one spelling. So is a final m that is printed
 * ṃ because the next line starts with a consonant, and an avagraha that only marks a merged ā, as in vā’pi.
 */
export const comparable = (text: string): string =>
  text.replace(/[\s-]/g, '').replace(/ā’+/g, 'ā').replace(/m$/, 'ṃ').replace(/ṅ(?=[kg])|ñ(?=[cj])|ṇ(?=[ṭḍ])|n(?=[td])|m(?=[pb])/g, 'ṃ')
