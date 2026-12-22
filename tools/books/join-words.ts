// Joins the words of a line that a source prints taken apart: "gata sattvā iva" is recited "gata sattveva". The rules
// are the regular ones between words. A form that stays as it is by exception (a dual in ī, ū or e) is not known to
// this file, so its caller must count the syllables of the result.
import { isVowel, toSounds } from '../../app/lib/sanskrit.ts'

const LONG: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', ṛ: 'ṝ' }
const SHORT: Record<string, string> = { ā: 'a', ī: 'i', ū: 'u', ṝ: 'ṛ' }
const VOICED = new Set(['g', 'gh', 'ṅ', 'j', 'jh', 'ñ', 'ḍ', 'ḍh', 'ṇ', 'd', 'dh', 'n', 'b', 'bh', 'm', 'y', 'r', 'l', 'v', 'h'])
const SOFT: Record<string, string> = { k: 'g', ṭ: 'ḍ', t: 'd', p: 'b' }
const NASAL: Record<string, string> = { k: 'ṅ', ṭ: 'ṇ', t: 'n', p: 'm' }
const AFTER_A: Record<string, string> = { a: 'ā', i: 'e', u: 'o', ṛ: 'ar', e: 'ai', ai: 'ai', o: 'au', au: 'au' }

/** The end of one word, a space if one stays, and the start of the next. */
function meet(before: string, after: string): string {
  const a = toSounds(before)
  const b = toSounds(after)
  const last = a.at(-1)!
  const first = b[0]!
  const stem = a.slice(0, -1).join('')
  const rest = b.slice(1).join('')
  const short = SHORT[first] ?? first
  if (isVowel(last) && isVowel(first)) {
    if (/^(sa|eṣa)$/.test(before)) return `${before} ${after}` // from saḥ and eṣaḥ, whose ḥ is gone
    const plain = SHORT[last] ?? last
    if (plain === 'a') return stem + AFTER_A[short]! + rest
    if (plain === short && LONG[plain]) return stem + LONG[plain] + rest
    if (plain === 'i') return `${stem}y${after}`
    if (plain === 'u') return `${stem}v${after}`
    if (plain === 'ṛ') return `${stem}r${after}`
    if (last === 'e' || last === 'o') return first === 'a' ? `${before} ’${rest}` : `${stem}a ${after}`
    if (last === 'ai') return `${stem}ā ${after}`
    return `${stem}āv ${after}`
  }
  if (last === 'ḥ') {
    const vowel = a.at(-2)!
    const base = a.slice(0, -2).join('')
    if (/^(sa|eṣa)ḥ$/.test(before) && first !== 'a') return `${stem} ${after}`
    if (['t', 'th'].includes(first)) return `${stem}s ${after}`
    if (['c', 'ch'].includes(first)) return `${stem}ś ${after}`
    if (['ṭ', 'ṭh'].includes(first)) return `${stem}ṣ ${after}`
    if (vowel === 'a') {
      if (first === 'a') return `${base}o ’${rest}`
      if (VOICED.has(first)) return `${base}o ${after}`
      if (isVowel(first)) return `${stem} ${after}`
    } else if (vowel === 'ā') {
      if (isVowel(first) || VOICED.has(first)) return `${stem} ${after}`
    } else if (first === 'r') return `${base}${LONG[vowel] ?? vowel} ${after}`
    else if (isVowel(first) || VOICED.has(first)) return `${stem}r ${after}`
  }
  if (last === 'm' && !isVowel(first)) return `${stem}ṃ ${after}`
  if (last === 'n') {
    const vowel = a.at(-2)!
    if (isVowel(first) && ['a', 'i', 'u', 'ṛ'].includes(vowel)) return `${before}n ${after}`
    if (['c', 'ch'].includes(first)) return `${stem}ṃś ${after}`
    if (['t', 'th'].includes(first)) return `${stem}ṃs ${after}`
    if (['j', 'jh', 'ś'].includes(first)) return `${stem}ñ ${after}`
  }
  if (last === 't') {
    if (['c', 'ch', 'j', 'jh', 'l'].includes(first)) return `${stem}${first[0]} ${after}`
    if (first === 'ś') return `${stem}c ch${rest}`
  }
  if (SOFT[last]) {
    if (['n', 'm'].includes(first)) return `${stem}${NASAL[last]} ${after}`
    if (first === 'h') return `${stem}${SOFT[last]} ${SOFT[last]}h${rest}`
    if (isVowel(first) || VOICED.has(first)) return `${stem}${SOFT[last]} ${after}`
  }
  return `${before} ${after}`
}

export function joinWords(line: string): string {
  const [first, ...others] = line.split(' ')
  let done = ''
  let open = first!
  for (const word of others) {
    const met = meet(open, word)
    const cut = met.lastIndexOf(' ')
    done += met.slice(0, cut + 1)
    open = met.slice(cut + 1)
  }
  return done + open
}

/** A line without its spaces and without the differences that are only spelling or common slips of typing. */
export const skeleton = (line: string): string =>
  line
    .replace(/[ ’]/g, '')
    .replace(/[ṅñṇnm](?=[^aāiīuūṛṝḷeo])/g, 'ṃ')
    .replace(/[mṃ]$/, 'ṃ')
    .replace(/cch/g, 'cc')
    .replace(/hkh/g, 'ḥkh')
    .replace(/([^aāiīuūṛṝḷeo])\1/g, '$1')
