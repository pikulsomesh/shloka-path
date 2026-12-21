import { normaliseRoman, toRoman } from '../lib/translit.ts'

/** The parts of a verse that search needs. */
export interface SearchableVerse {
  id: string
  /** The verse's number as shown to the reader, if it has one. */
  number?: number
  /** Where the verse belongs, such as "Name verse" or "Closing verse". */
  place: string
  lines: { printed: string; words: { name?: number; form: string; meaning?: string }[] }[]
}

export type Hit =
  | { kind: 'verse'; verse: string; place: string; number?: number; line: string }
  | { kind: 'name'; verse: string; place: string; number?: number; name: number; form: string; meaning?: string }

/**
 * One key for the many ways people type a word: viṣṇu, vishnu, Vishnoo and विष्णु all become "visnu".
 * It is looser than the spelling on purpose and is never shown.
 */
export function looseKey(text: string): string {
  return toRoman(normaliseRoman(text))
    .replace(/[ṛṝ]/g, 'ri')
    .replace(/[ḷḹ](?![aāiīuūeo])/g, 'li')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/w/g, 'v')
    .replace(/x/g, 'ks')
    .replace(/([bcdgjkpstl])h/g, '$1')
    .replace(/(?:gny|jny|dny|gn)/g, 'jn')
    .replace(/h(?=[kps])/g, '')
    .replace(/m(?=[bcdgjknpsty])/g, 'n')
    .replace(/(.)\1+/g, '$1')
}

/** Keeps sh and breath sounds apart, so that shankha finds śaṅkha before saṅka. */
function nearKey(text: string): string {
  return toRoman(normaliseRoman(text))
    .replace(/[śṣ]/g, 'sh')
    .replace(/[ṛṝ]/g, 'ri')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/ch+|c/g, 'ch')
    .replace(/w/g, 'v')
}

/** The query's key, then the same with endings that change when more is typed or the next word joins on. */
function queryKeys(query: string): string[] {
  const key = looseKey(query)
  const keys = [key]
  if (key.endsWith('m')) keys.push(key.slice(0, -1) + 'n')
  if (key.endsWith('h')) keys.push(key.slice(0, -1))
  // ṛ is said and typed "ru" in several languages, as in Krushna.
  for (const each of [...keys]) if (each.includes('ru')) keys.push(each.replace(/ru/g, 'ri'))
  return keys.filter((each) => each.length > 1)
}

/** Spelling-exact form, used to put a correctly marked search first. */
const exactKey = (text: string) => toRoman(normaliseRoman(text)).replace(/[\s-]/g, '')

const plainWords = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)

interface Entry {
  hit: Hit
  loose: string
  near: string
  exact: string
  english: string[]
}

export interface SearchIndex {
  verses: Entry[]
  names: Entry[]
}

export function buildIndex(verses: SearchableVerse[]): SearchIndex {
  const index: SearchIndex = { verses: [], names: [] }
  for (const { id, number, place, lines } of verses) {
    for (const { printed, words } of lines) {
      index.verses.push({
        hit: { kind: 'verse', verse: id, place, number, line: printed },
        near: nearKey(printed),
        loose: looseKey(printed),
        exact: exactKey(printed),
        english: [],
      })
      for (const { name, form, meaning } of words) {
        if (name === undefined) continue
        index.names.push({
          hit: { kind: 'name', verse: id, place, number, name, form, meaning },
          near: nearKey(form),
          loose: looseKey(form),
          exact: exactKey(form),
          english: plainWords(meaning ?? ''),
        })
      }
    }
  }
  return index
}

/** Reads "43", "verse 43", "shloka 43", "name 998", "#998" and the same in Devanagari digits. */
function readNumber(query: string): { number: number; only?: Hit['kind'] } | null {
  const text = query.trim().toLowerCase().replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
  const match = /^(?:(verse|v|shloka|sloka|śloka|name|nama|nāma|n|#)\.?\s*)?(\d{1,4})$/u.exec(text)
  if (!match) return null
  const [, word, digits] = match
  const only = !word ? undefined : /^(n|#)/.test(word) ? 'name' : 'verse'
  return { number: Number(digits), only }
}

/** Lower is better, and null is no match. */
function rank(entry: Entry, loose: string[], near: string, exact: string, english: string[]): number | null {
  if (exact && entry.exact.replace(/ḥ$/, '') === exact.replace(/ḥ$/, '')) return 0
  let best: number | null = null
  for (const key of loose) {
    const at = entry.loose.indexOf(key)
    if (at < 0) continue
    const whole = at === 0 && /^[hm]?$/.test(entry.loose.slice(key.length))
    const score = (whole ? 1 : at === 0 ? 2 : 4) + (entry.exact.includes(exact) ? 0 : entry.near.includes(near) ? 0.25 : 0.5)
    best = Math.min(best ?? score, score)
  }
  if (best !== null && best < 3) return best
  const inEnglish = english.length > 0 && english.every((word) => entry.english.some((own) => own.startsWith(word)))
  return inEnglish ? Math.min(best ?? 5, 3) : best
}

/** The best matches first. Names come before verse lines when both match equally well. */
export function search(index: SearchIndex, query: string, limit = 40): { hits: Hit[]; total: number } {
  const jump = readNumber(query)
  if (jump) {
    const hits: Hit[] = []
    const verse = index.verses.find(({ hit }) => hit.kind === 'verse' && hit.number === jump.number)
    const name = index.names.find(({ hit }) => hit.kind === 'name' && hit.name === jump.number)
    if (verse && jump.only !== 'name') hits.push(verse.hit)
    if (name && jump.only !== 'verse') hits.push(name.hit)
    return { hits, total: hits.length }
  }

  const keys = queryKeys(query)
  if (keys.length === 0) return { hits: [], total: 0 }
  // Words typed apart may be joined, with changed sounds, in the line itself.
  const apart = query.trim().split(/[\s-]+/).map(queryKeys)
  const hasAll = (entry: Entry) => apart.length > 1 && apart.every((word) => word.some((key) => entry.loose.includes(key)))
  const near = nearKey(query)
  const exact = exactKey(query)
  const english = plainWords(query)
  const found: { hit: Hit; score: number }[] = []
  for (const entry of [...index.names, ...index.verses]) {
    const score = rank(entry, keys, near, exact, english) ?? (hasAll(entry) ? 4.6 : null)
    if (score !== null) found.push({ hit: entry.hit, score: entry.hit.kind === 'verse' ? score + 0.2 : score })
  }
  found.sort((a, b) => a.score - b.score)
  return { hits: found.slice(0, limit).map(({ hit }) => hit), total: found.length }
}
