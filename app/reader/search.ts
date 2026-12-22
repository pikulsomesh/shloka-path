import { fromIndianScript } from '../lib/scripts.ts'

/** The parts of a verse that search needs. */
export interface SearchableVerse {
  id: string
  /** Id of the text it belongs to. */
  text: string
  /** How the verse is labelled, such as "Viṣṇu Sahasranāma, verse 7". */
  title: string
  number?: number
  meaning?: string
  /** The meaning in the reader's language, where there is one. */
  translated?: string
  lines: { printed: string; words: { name?: number; form: string; meaning?: string; translated?: string }[] }[]
}

interface Place {
  verse: string
  text: string
  title: string
  number?: number
}
export type Hit = Place & ({ kind: 'verse'; line: string } | { kind: 'name'; name: number; form: string; meaning?: string; translated?: string })

export interface Result {
  hits: Hit[]
  /** How many match, including those past the limit. */
  total: number
}

/** One spelling for each sound, in Roman, whichever script or accents were typed. */
const spell = (text: string): string =>
  fromIndianScript(text.normalize('NFC').replace(/ॐ/g, 'ओं').replace(/[\u200c\u200d]/g, ''))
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

/**
 * Tamil writes k, kh, g and gh with one letter, and often uses ச for ś, s and j. People also add vowels between
 * consonants, as in கிருஷ்ணன். So Tamil is compared in rows of sounds, first with the vowels and then without.
 */
export const tamilKey = (text: string, vocalicR = 'ri'): string =>
  looseKey(spell(text).replace(/[cjśṣ]h?/g, 's').replace(/g/g, 'k').replace(/ḍ/g, 'ṭ').replace(/d/g, 't').replace(/b/g, 'p'), vocalicR)
const consonants = (key: string): string => key.replace(/[aeiou]/g, '')
export const TAMIL = /\p{Script=Tamil}/u

const LEAST = 2

/** Keys to try together. More typing, or the next word, can change how a word ends. */
export function typedKeys(text: string, key = looseKey(text)): string[] {
  const keys = [key]
  if (key.endsWith('m')) keys.push(key.slice(0, -1) + 'n')
  if (key.endsWith('h')) keys.push(key.slice(0, -1))
  if (/([aiu])h\1$/.test(key)) keys.push(key.slice(0, -2)) // vishnuhu, ramaha
  if (/^ea?sv/.test(key)) keys.push(key.replace(/^ea?/, 'i'))
  return keys.filter((each) => each.length >= LEAST)
}

/** Without the endings that are added in speech or in other languages: keshavan, vaikuntham. */
export function trimmedKeys(keys: string[]): string[] {
  return keys
    .map((key) => key.replace(/a[nm]?$/, ''))
    .filter((key, i) => key !== keys[i] && key.length >= 4)
}

const STOP_WORDS = new Set('a an and as at by for from he her his in is it its of on or she that the to who whose with'.split(' '))

/** The words of a meaning, in English or in an Indian script. Accents on Roman letters do not count. */
const meaningWords = (text: string): string[] =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^\p{L}\p{M}]+/u).filter((word) => word !== '' && !STOP_WORDS.has(word))

const singular = (word: string): string => (word.length > 3 ? word.replace(/s$/, '') : word)

interface Entry {
  hit: Hit
  loose: string[]
  /** Filled in by the first search in Tamil. */
  tamil?: string[]
  near: string
  exact: string
  /** The words of its meaning, once for each language. */
  meanings: string[][]
}

export type SearchIndex = Entry[]

export function buildIndex(verses: SearchableVerse[]): SearchIndex {
  const names: Entry[] = []
  const lines: Entry[] = []
  const entry = (hit: Hit, sanskrit: string, ...meanings: (string | undefined)[]): Entry => ({
    hit,
    // ṛ is typed as ri, ru or a plain r.
    loose: [...new Set(['ri', 'ru', 'r'].map((r) => looseKey(sanskrit, r)))],
    near: nearKey(sanskrit),
    exact: exactKey(sanskrit),
    meanings: meanings.flatMap((meaning) => (meaning ? [meaningWords(meaning)] : [])),
  })
  for (const { id, text, title, number, meaning, translated, lines: own } of verses) {
    const place = { verse: id, text, title, number }
    own.forEach(({ printed, words }, i) => {
      lines.push(entry({ ...place, kind: 'verse', line: printed }, printed, ...(i === 0 ? [meaning, translated] : [])))
      for (const word of words) {
        if (word.name === undefined) continue
        names.push(entry({ ...place, kind: 'name', name: word.name, form: word.form, meaning: word.meaning, translated: word.translated }, word.form, word.meaning, word.translated))
      }
    })
  }
  return [...names, ...lines]
}

/** Digits of any Indian script as 0 to 9. They stand in the same place in each script's own block of 128 letters. */
export const plainDigits = (text: string): string =>
  text.replace(/[\u0900-\u0d7f]/g, (letter) => {
    const digit = (letter.charCodeAt(0) % 0x80) - 0x66
    return digit >= 0 && digit <= 9 ? String(digit) : letter
  })

/** Reads "43", "verse 43", "shloka no. 43", "name 998", "#998", and the same in Devanagari. */
function readNumber(query: string): { number: number; only?: Hit['kind'] } | null {
  const text = plainDigits(query.trim().toLowerCase())
  const match = /^(?:(#|[\p{L}\p{M}]+)\.?\s*)?(?:(?:no|number)\b\.?\s*)?(\d{1,4})\.?$/u.exec(text)
  if (!match) return null
  const [, label, digits] = match
  const number = Number(digits)
  if (!label || /^(no|number)$/.test(label)) return { number }
  if (/^(#|n|names?|n[aā]mas?|नाम)$/u.test(label)) return { number, only: 'name' }
  if (/^(v|verses?|sh?lok(a|as|am)?|ślokaḥ?|श्लोकः?)$/u.test(label)) return { number, only: 'verse' }
  return null
}

function jump(index: SearchIndex, { number, only }: { number: number; only?: Hit['kind'] }, reading: string): Hit[] {
  const withNames = new Set(index.filter(({ hit }) => hit.kind === 'name').map(({ hit }) => hit.verse))
  const verses = new Map<string, Hit>() // the first line of each verse with this number
  const names: Hit[] = []
  for (const { hit } of index) {
    if (hit.kind === 'name') {
      if (hit.name === number) names.push(hit)
    } else if (hit.number === number && !verses.has(hit.verse)) verses.set(hit.verse, hit)
  }
  // Prayers and other texts number their verses from 1 again. The text being read comes first, then verses of names.
  const here = (hit: Hit) => Number(hit.text === reading)
  const found = [...verses.values()].sort((a, b) => here(b) - here(a) || Number(withNames.has(b.verse)) - Number(withNames.has(a.verse)))
  names.sort((a, b) => here(b) - here(a))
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

/** A match at the start is better than one inside. */
function rankPlace(text: string, keys: string[]): number {
  if (keys.some((key) => text.startsWith(key))) return 3
  return keys.some((key) => text.includes(key)) ? 4 : Infinity
}

const rankMeaning = (entry: Entry, words: string[]): number => Math.min(...entry.meanings.map((meaning) => rankWords(meaning, words)))

function rankWords(meaning: string[], words: string[]): number {
  if (words.length === 0 || meaning.length === 0) return Infinity
  const own = meaning.map(singular)
  if (words.every((word) => own.includes(singular(word)))) return own.length === words.length ? 2 : 2.5
  return words.every((word) => word.length > 2 && own.some((each) => each.startsWith(singular(word)))) ? 5 : Infinity
}

export interface Scored<T> {
  hit: T
  /** Lower is better. Below 2, the whole word is the same. */
  score: number
}

export interface Ranked {
  found: Scored<Hit>[]
  /** Nothing matched as it was typed, so these only come near it. */
  loosely?: boolean
  /** A verse or a name was asked for by its number. */
  byNumber?: boolean
}

export function search(index: SearchIndex, query: string, limit = 40, reading = ''): Result {
  const { found } = rank(index, query, reading)
  return { hits: found.slice(0, limit).map(({ hit }) => hit), total: found.length }
}

/**
 * The best matches first. Where two match equally well, the text being read comes before other texts, and a name before
 * a verse line.
 */
export function rank(index: SearchIndex, query: string, reading = ''): Ranked {
  const number = readNumber(query)
  if (number) return { found: jump(index, number, reading).map((hit) => ({ hit, score: 0 })), byNumber: true }

  const keys = typedKeys(query)
  if (keys.length === 0) return { found: [] }
  const near = nearKey(query)
  const exact = exactKey(query)
  const meant = meaningWords(query)
  const apart = query.trim().split(/[\s-]+/).map((word) => typedKeys(word))

  const collect = (rank: (entry: Entry) => number, loosely = true): Ranked | null => {
    const found = index
      .map((entry) => ({ hit: entry.hit, score: rank(entry) + (entry.hit.kind === 'verse' ? 0.1 : 0) + (entry.hit.text === reading ? 0 : 0.01) }))
      .filter(({ score }) => score < Infinity)
      .sort((a, b) => a.score - b.score)
    return found.length > 0 ? { found, loosely } : null
  }

  const trimmed = trimmedKeys(keys)
  if (TAMIL.test(query)) {
    const own = typedKeys(query, tamilKey(query))
    const inRows = [...own, ...trimmedKeys(own)]
    const bones = own.map((key) => consonants(key).replace(/[nm]$/, '')).filter((key) => key.length >= 3)
    const rows = (entry: Entry) =>
      (entry.tamil ??= ['ri', 'ru'].map((r) => tamilKey(entry.hit.kind === 'name' ? entry.hit.form : entry.hit.line, r)))
    const best = (entry: Entry, parts: string[], change = (key: string) => key) =>
      Math.min(...rows(entry).map((row) => rankPlace(change(row), parts)))
    return (
      collect((entry) => Math.min(rankSanskrit(entry, keys, near, exact), best(entry, inRows) + 0.5), false) ??
      collect((entry) => best(entry, bones, consonants)) ?? { found: [] }
    )
  }
  const bare = keys.map(skeleton).filter((key) => key.length >= 4)
  return (
    collect((entry) => Math.min(rankSanskrit(entry, keys, near, exact), rankMeaning(entry, meant)), false) ??
    // Words typed apart may be joined, with changed sounds, in the line.
    (apart.length > 1
      ? collect(({ loose }) => (apart.every((word) => word.some((key) => loose.some((own) => own.includes(key)))) ? 1 : Infinity))
      : null) ??
    collect((entry) => rankSanskrit(entry, trimmed, near, exact)) ??
    collect(({ loose }) => Math.min(...loose.map((own) => rankPlace(skeleton(own), bare)))) ?? { found: [] }
  )
}
