import { looseKey, plainDigits, rank, TAMIL, tamilKey, trimmedKeys, typedKeys, type Hit, type Scored, type SearchIndex } from './search.ts'

/** Something to open that is not a verse or a name: a text, a story, a page of the app. */
export interface Place {
  href: string
  /** What it is, in the reader's language, such as "Story". */
  kind: string
  /** The English words for that, with commas between them. */
  kindWords: string
  /** The title that is shown, and then the same title in English. */
  titles: string[]
  about?: string
  /** Other words and phrases that people may look for it by. */
  words: string[]
  /** For a part of a text: words for the whole text. They count only beside a word of the part's own. */
  of?: string[]
  /** The paragraphs of a story or a lesson. */
  body?: string[]
  /** It is in English, whatever language the menus are in. */
  english?: boolean
  /** The id of a text, for the text itself. */
  text?: string
}

/** `quote` is the sentence that has the words, when nothing that is shown has them. */
export interface PlaceHit { kind: 'place'; place: Place; quote?: string }
export type Found = Hit | PlaceHit
export interface Results {
  hits: Found[]
  /** How many match, including those past the limit. */
  total: number
}

/** Words that say little about what somebody looks for. */
const STOP_WORDS = new Set('a an and are as at behind by can do does for from how i in is it its me my of on or should that the this to was we what when where which who why with you'.split(' '))

const stem = (word: string): string => (word.length < 4 ? word : word.endsWith('ies') ? word.slice(0, -3) + 'y' : word.replace(/s$/, ''))

/** Every way to write one word that counts as the same word. */
type Word = string[]

const known = new Map<string, Word>()
function wordOf(text: string): Word {
  let keys = known.get(text)
  if (!keys) {
    const plain = stem(text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    known.set(text, (keys = [...new Set([plain, ...[text, plain].flatMap((each) => ['ri', 'ru', 'r'].map((r) => looseKey(each, r)))])].filter(Boolean)))
  }
  return keys
}

const split = (text: string): string[] =>
  plainDigits(text.normalize('NFC')).toLowerCase().split(/[^\p{L}\p{M}0-9]+/u).filter((word) => word !== '' && !STOP_WORDS.has(word))
const wordsOf = (text: string): Word[] => split(text).map(wordOf)

const inTamil = new Map<string, string>()
function rowsOf(key: string): string {
  let row = inTamil.get(key)
  if (row === undefined) inTamil.set(key, (row = tamilKey(key)))
  return row
}

/** 2 when a typed word is the whole word, 1 when it is the start of it, and 0 when it is neither. */
function match(word: Word, typed: Typed): 0 | 1 | 2 {
  if (word.some((key) => typed.keys.includes(key))) return 2
  if (typed.tamil && word.some((key) => rowsOf(key).startsWith(typed.tamil!))) return 1
  if (/^\d+$/.test(typed.text)) return 0
  return word.some((key) => typed.starts.some((start) => key.startsWith(start))) ? 1 : 0
}

interface Typed {
  text: string
  keys: string[]
  /** Also without an ending: sahasranamam. */
  starts: string[]
  /** For a word in Tamil, which writes several sounds with one letter: without its ending. */
  tamil?: string
}

function typedWord(text: string): Typed {
  const keys = [...new Set([...wordOf(text), ...typedKeys(text)])]
  const tamil = TAMIL.test(text) ? tamilKey(text).replace(/([aeiou]+|a?[nm])$/, '') : ''
  return { text, keys, ...(tamil.length > 2 && { tamil }), starts: [...keys, ...trimmedKeys(keys)].filter(({ length }) => length > 1) }
}

interface Entry {
  place: Place
  titles: Word[][]
  phrases: Word[][]
  of: Word[][]
  kind: Word[]
  about: Word[]
  /** Each sentence, and its words. */
  body: { text: string; words: Word[] }[]
}
export type PlaceIndex = Entry[]

export const buildPlaces = (places: Place[]): PlaceIndex =>
  places.map((place) => ({
    place,
    titles: place.titles.map(wordsOf),
    phrases: place.words.map(wordsOf),
    of: (place.of ?? []).map(wordsOf),
    kind: wordsOf(`${place.kind} ${place.kindWords}`),
    about: wordsOf(place.about ?? ''),
    body: (place.body ?? []).flatMap((text) => text.split(/(?<=[.?!]”?) /)).map((text) => ({ text, words: wordsOf(text) })),
  }))

/** The same words, with nothing left over. */
const isWhole = (phrase: Word[], typed: Typed[]): boolean =>
  phrase.length === typed.length && phrase.every((word, i) => match(word, typed[i]!) === 2)
const has = (words: Word[], typed: Typed): boolean => words.some((word) => match(word, typed) > 0)
/** In running text a word counts only as a whole, or by four letters or more from its start. */
const says = (words: Word[], typed: Typed): boolean =>
  words.some((word) => { const how = match(word, typed); return typed.text.length > 2 && (how === 2 || (how === 1 && typed.text.length > 3)) })

// Scores stand beside those of verses and names in search.ts: a name below 2, a name by its meaning at 2, and a word of a
// meaning at 2.5. So a title comes before a verse that only has the word in it.

/** From here on, the words are only in the running text. */
const WEAK = 4

function rankPlace({ place, titles, phrases, of, kind, about, body }: Entry, typed: Typed[], joined: string): Scored<PlaceHit> | null {
  const hit = (score: number, quote?: string): Scored<PlaceHit> => ({ hit: { kind: 'place', place, ...(quote && { quote }) }, score })
  if (titles.some((title) => isWhole(title, typed))) return hit(1.5)
  // What bears the name comes before what is only about it: a hymn to Hanumān before the Rāmāyaṇa.
  if (phrases.some((phrase) => isWhole(phrase, typed))) return hit(typed.every((word) => titles.some((title) => has(title, word))) ? 1.6 : 1.7)
  // Written as one word: vishnusahasranama.
  if (joined.length > 6 && [...place.titles, ...place.words].some((title) => looseKey(title).includes(joined))) return hit(2.2)

  let [farthest, borrowed] = [0, 0]
  let ofKind = false
  const missing: Typed[] = []
  for (const word of typed) {
    if (titles.some((title) => has(title, word))) continue
    if (phrases.some((phrase) => has(phrase, word))) farthest = Math.max(farthest, 1)
    else if (of.some((phrase) => has(phrase, word))) borrowed++
    else if (kind.some((own) => match(own, word) === 2)) {
      ofKind = true
      borrowed++
    }
    else if (says(about, word)) farthest = Math.max(farthest, 2)
    else {
      missing.push(word)
      farthest = 3
    }
  }
  if (borrowed === typed.length) return null
  // A text or a book with the word in its title: krishna finds the Kṛṣṇāṣṭakam.
  if (farthest + borrowed === 0 && (place.text || place.href.startsWith('#/book/'))) return hit(1.65)
  if (farthest < 2) return hit(2.2 + farthest / 10)
  const sentences = body.filter(({ words }) => missing.some((word) => says(words, word)))
  if (!missing.every((word) => sentences.some(({ words }) => says(words, word)))) return null
  const best = sentences.toSorted((a, b) => missing.filter((word) => says(b.words, word)).length - missing.filter((word) => says(a.words, word)).length)[0]
  // The more it speaks of them, the better.
  return hit((ofKind ? 2.49 : WEAK + 0.3) - Math.min(sentences.length, 9) / 100, best?.text)
}

/** "gita 12 15" is chapter 12, verse 15, and "lalita 5" is a verse 5. */
function versesIn(index: SearchIndex, places: PlaceIndex, query: string): Scored<Hit>[] {
  const [, name = '', first = '', second] = /^(.*?[^\d\s.:,-])[\s.:,-]+(\d{1,4})(?:[\s.:,-]+(\d{1,4}))?$/u.exec(plainDigits(query.trim())) ?? []
  const typed = split(name).map(typedWord)
  if (typed.length === 0) return []
  const texts = new Set(places.flatMap(({ place: { text }, titles, phrases }) =>
    text && typed.every((word) => [...titles, ...phrases].some((words) => has(words, word))) ? [text] : []))
  const number = Number(second ?? first)
  const verses = new Map<string, Hit>()
  for (const { hit } of index) {
    if (hit.kind !== 'verse' || !texts.has(hit.text) || hit.number !== number || verses.has(hit.verse)) continue
    if (second === undefined || hit.verse.split('-').includes(first)) verses.set(hit.verse, hit)
  }
  return [...verses.values()].map((hit) => ({ hit, score: 2.35 }))
}

/** At most this many places, so that the verses keep their room, and few of those that only mention the words. */
const MOST = 12
const MOST_WEAK = 5

/** Verses, names and everything else that can be opened, in one list with the best first. */
export function find(index: SearchIndex, places: PlaceIndex, query: string, limit = 40, reading = ''): Results {
  const own = rank(index, query, reading)
  const typed = own.byNumber ? [] : split(query).map(typedWord)
  const joined = looseKey(query)
  const ranked = typed.length === 0 || joined.length < 2 ? [] : places.flatMap((entry) => rankPlace(entry, typed, joined) ?? []).sort((a, b) => a.score - b.score)
  const strong = ranked.filter(({ score }) => score < WEAK)

  const numbered = typed.length === 0 ? [] : versesIn(index, places, query)
  // Far guesses at a verse are no use beside a page that has the very words.
  const verses = [...numbered, ...(own.loosely && strong.length + numbered.length > 0 ? [] : own.found)]
  const shown = [...strong, ...ranked.slice(strong.length).slice(0, MOST_WEAK)].slice(0, MOST)
  const hits = [...shown, ...verses.slice(0, limit - shown.length)].sort((a, b) => a.score - b.score)
  return { hits: hits.map(({ hit }) => hit), total: ranked.length + verses.length }
}
