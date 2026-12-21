import { toRoman } from '../lib/sanskrit.ts'

/** The parts of a verse that search needs. */
export interface SearchableVerse {
  id: string
  /** How the verse is labelled, such as "Verse 7". */
  title: string
  number?: number
  meaning?: string
  lines: { printed: string; words: { name?: number; form: string; meaning?: string }[] }[]
}

interface Place {
  verse: string
  title: string
  number?: number
}
export type Hit = Place & ({ kind: 'verse'; line: string } | { kind: 'name'; name: number; form: string; meaning?: string })

export interface Result {
  hits: Hit[]
  /** How many match, including those past the limit. */
  total: number
}

/** One spelling for each sound, in Roman, whichever script or accents were typed. */
const spell = (text: string): string =>
  toRoman(text.normalize('NFC').replace(/ॐ/g, 'ओं').replace(/[\u200c\u200d]/g, ''))
    .toLowerCase()
    .replace(/ṁ/g, 'ṃ')
    .replace(/ē/g, 'e')
    .replace(/ō/g, 'o')
    .replace(/r̥/g, 'ṛ')

const letters = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '')

/** Spelling with every accent, so that an exactly typed word comes first. */
const exactKey = (text: string): string => spell(text).replace(/[^\p{L}\p{M}0-9]/gu, '').replace(/ḥ$/, '')

/** Keeps sh, breath sounds, b and v apart, so that shankha finds śaṅkha before saṅka. */
const nearKey = (text: string): string =>
  letters(spell(text).replace(/[śṣ]/g, 'sh').replace(/ṛ/g, 'ri')).replace(/ch+|c/g, 'ch').replace(/w/g, 'v')

/**
 * One key for the many ways people type a word. Vishnu, vishnoo, bishnu and विष्णु all become "visnu".
 * It is looser than the spelling on purpose, and nobody sees it.
 */
export function looseKey(text: string, vocalicR = 'ri'): string {
  return letters(spell(text).replace(/[ṛṝ]/g, vocalicR).replace(/ḷ/g, 'li'))
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ou/g, 'au')
    .replace(/w/g, 'v')
    .replace(/x/g, 'ks')
    .replace(/m(?=[bcdghjknpstvy])/g, 'n')
    .replace(/ng?h/g, 'nh')
    .replace(/([bcdgjkpst])h+/g, '$1')
    .replace(/b/g, 'v')
    .replace(/h(?=[kps])/g, '')
    .replace(/jny?|gny?|dny|gy/g, 'gn')
    .replace(/cy/g, 'c')
    .replace(/(.)\1+/g, '$1')
}

/** Hindi and Bengali often leave out a short a or the s in kṣ: parmatma, lakhmi. Used only when nothing else matches. */
const skeleton = (key: string): string => key.replace(/ks/g, 'k').replace(/a/g, '')

const LEAST = 2

/** Keys to try together. More typing, or the next word, can change how a word ends. */
function typedKeys(text: string): string[] {
  const key = looseKey(text)
  const keys = [key]
  if (key.endsWith('m')) keys.push(key.slice(0, -1) + 'n')
  if (key.endsWith('h')) keys.push(key.slice(0, -1))
  if (/([aiu])h\1$/.test(key)) keys.push(key.slice(0, -2)) // vishnuhu, ramaha
  if (/^ea?sv/.test(key)) keys.push(key.replace(/^ea?/, 'i'))
  return keys.filter((each) => each.length >= LEAST)
}

/** Without the endings that are added in speech or in other languages: keshavan, vaikuntham. */
function trimmedKeys(keys: string[]): string[] {
  return keys
    .map((key) => key.replace(/a[nm]?$/, ''))
    .filter((key, i) => key !== keys[i] && key.length >= 4)
}

const STOP_WORDS = new Set('a an and as at by for from he her his in is it its of on or she that the to who whose with'.split(' '))

const englishWords = (text: string): string[] =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/).filter((word) => word !== '' && !STOP_WORDS.has(word))

const singular = (word: string): string => (word.length > 3 ? word.replace(/s$/, '') : word)

interface Entry {
  hit: Hit
  loose: string[]
  near: string
  exact: string
  english: string[]
}

export type SearchIndex = Entry[]

export function buildIndex(verses: SearchableVerse[]): SearchIndex {
  const names: Entry[] = []
  const lines: Entry[] = []
  const entry = (hit: Hit, sanskrit: string, english = ''): Entry => ({
    hit,
    // ṛ is typed as ri, ru or a plain r.
    loose: [...new Set(['ri', 'ru', 'r'].map((r) => looseKey(sanskrit, r)))],
    near: nearKey(sanskrit),
    exact: exactKey(sanskrit),
    english: englishWords(english),
  })
  for (const { id, title, number, meaning, lines: own } of verses) {
    const place = { verse: id, title, number }
    own.forEach(({ printed, words }, i) => {
      lines.push(entry({ ...place, kind: 'verse', line: printed }, printed, i === 0 ? meaning : ''))
      for (const word of words) {
        if (word.name === undefined) continue
        names.push(entry({ ...place, kind: 'name', name: word.name, form: word.form, meaning: word.meaning }, word.form, word.meaning))
      }
    })
  }
  return [...names, ...lines]
}

/** Reads "43", "verse 43", "shloka no. 43", "name 998", "#998", and the same in Devanagari. */
function readNumber(query: string): { number: number; only?: Hit['kind'] } | null {
  const text = query.trim().toLowerCase().replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
  const match = /^(?:(#|[\p{L}\p{M}]+)\.?\s*)?(?:(?:no|number)\b\.?\s*)?(\d{1,4})\.?$/u.exec(text)
  if (!match) return null
  const [, label, digits] = match
  const number = Number(digits)
  if (!label || /^(no|number)$/.test(label)) return { number }
  if (/^(#|n|names?|n[aā]mas?|नाम)$/u.test(label)) return { number, only: 'name' }
  if (/^(v|verses?|sh?lok(a|as|am)?|ślokaḥ?|श्लोकः?)$/u.test(label)) return { number, only: 'verse' }
  return null
}

function jump(index: SearchIndex, { number, only }: { number: number; only?: Hit['kind'] }): Hit[] {
  const withNames = new Set(index.filter(({ hit }) => hit.kind === 'name').map(({ hit }) => hit.verse))
  const verses = new Map<string, Hit>() // the first line of each verse with this number
  const names: Hit[] = []
  for (const { hit } of index) {
    if (hit.kind === 'name') {
      if (hit.name === number) names.push(hit)
    } else if (hit.number === number && !verses.has(hit.verse)) verses.set(hit.verse, hit)
  }
  // Prayers and other texts number their verses from 1 again. The verses of names come first.
  const found = [...verses.values()].sort((a, b) => Number(withNames.has(b.verse)) - Number(withNames.has(a.verse)))
  return [...(only === 'name' ? [] : found), ...(only === 'verse' ? [] : names)]
}

/** How well the Sanskrit matches. Lower is better, and Infinity is no match. */
function rankSanskrit(entry: Entry, keys: string[], near: string, exact: string): number {
  if (exact !== '' && entry.exact === exact) return 0
  const closeness = entry.exact.includes(exact) ? 0 : entry.near.includes(near) ? 0.2 : 0.4
  let best = Infinity
  for (const loose of entry.loose) {
    for (const key of keys) {
      const at = loose.indexOf(key)
      if (at < 0) continue
      const whole = at === 0 && /^[hm]?$/.test(loose.slice(key.length))
      best = Math.min(best, (whole ? 1 : at === 0 ? 3 : 4) + closeness)
    }
  }
  return best
}

function rankEnglish(entry: Entry, words: string[]): number {
  if (words.length === 0 || entry.english.length === 0) return Infinity
  const own = entry.english.map(singular)
  if (words.every((word) => own.includes(singular(word)))) return own.length === words.length ? 2 : 2.5
  return words.every((word) => word.length > 2 && own.some((each) => each.startsWith(singular(word)))) ? 5 : Infinity
}

/** The best matches first. Where a name and a verse line match equally well, the name comes first. */
export function search(index: SearchIndex, query: string, limit = 40): Result {
  const number = readNumber(query)
  if (number) {
    const hits = jump(index, number)
    return { hits: hits.slice(0, limit), total: hits.length }
  }

  const keys = typedKeys(query)
  if (keys.length === 0) return { hits: [], total: 0 }
  const near = nearKey(query)
  const exact = exactKey(query)
  const english = englishWords(query)
  const apart = query.trim().split(/[\s-]+/).map(typedKeys)

  const collect = (rank: (entry: Entry) => number): Result | null => {
    const found = index
      .map((entry) => ({ hit: entry.hit, score: rank(entry) + (entry.hit.kind === 'verse' ? 0.1 : 0) }))
      .filter(({ score }) => score < Infinity)
      .sort((a, b) => a.score - b.score)
    return found.length > 0 ? { hits: found.slice(0, limit).map(({ hit }) => hit), total: found.length } : null
  }

  const trimmed = trimmedKeys(keys)
  const bare = keys.map(skeleton).filter((key) => key.length >= 4)
  return (
    collect((entry) => Math.min(rankSanskrit(entry, keys, near, exact), rankEnglish(entry, english))) ??
    // Words typed apart may be joined, with changed sounds, in the line.
    (apart.length > 1
      ? collect(({ loose }) => (apart.every((word) => word.some((key) => loose.some((own) => own.includes(key)))) ? 1 : Infinity))
      : null) ??
    collect((entry) => rankSanskrit(entry, trimmed, near, exact)) ??
    collect(({ loose }) => {
      const at = Math.min(...loose.flatMap((own) => bare.map((key) => skeleton(own).indexOf(key))).filter((found) => found >= 0))
      return at === 0 ? 1 : at < Infinity ? 2 : Infinity
    }) ?? { hits: [], total: 0 }
  )
}
