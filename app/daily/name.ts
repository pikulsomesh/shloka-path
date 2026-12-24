import { findText, findVerse, namesOf, type Text } from '../lib/text'
import { nameSource, type Source } from '../meanings/sources'
import type { Day } from '../progress/format'
import type { ListedNames } from '../../tools/list-names'

const lists = import.meta.glob<ListedNames>([
  '../../content/texts/{durga,ganesha,hanuman,krishna,rama,saraswati,shiva,subrahmanya,surya}-108/20-names.json',
], { eager: true, import: 'default', query: '?listed' })

export interface DailyName {
  text: Text
  verse: number
  /** What Japa calls it. See japa/item.ts. */
  key: string
  roman: string
  meaning: string
  source: Source
  /** Its number, in a text that numbers its names. */
  n?: number
  meaningSource?: string
}

const numbered = (id: string): (() => DailyName)[] =>
  namesOf(id).map((name) => () => ({
    text: findText(id)!, verse: name.verse, key: `${id}-names-${name.verse}/${name.n}`, roman: name.roman,
    meaning: name.meaning, source: nameSource(name), n: name.n, meaningSource: name.meaningSource,
  }))

const listed = (list: ListedNames): (() => DailyName)[] =>
  Object.entries(list).flatMap(([id, names]) => names.map(([part, roman, form, meaning]) => () => {
    const { text, verse } = findVerse(id)!
    return { text, verse: verse.number!, key: `${id}/${part}`, roman, meaning, source: { kind: 'words', form } as const }
  }))

/** The names of each book that has names of a god or goddess with a meaning each. */
export const books = [numbered('vsn'), numbered('lsn'), ...Object.values(lists).map(listed)]

/** The same numbers in the same order for the same seed, so that every device draws the same name. (mulberry32) */
function numbersFrom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** 0 up to size - 1, shuffled. */
function shuffled(size: number, seed: number): number[] {
  const random = numbersFrom(seed)
  const order = Array.from({ length: size }, (_, i) => i)
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  return order
}

/** The books in the order of one round. The first is never the last of the round before. */
function orderIn(round: number): number[] {
  const order = shuffled(books.length, round)
  if (order[0] === shuffled(books.length, round - 1).at(-1)) [order[0], order[1]] = [order[1]!, order[0]!]
  return order
}

const dayNumber = (day: Day) => Date.parse(`${day}T00:00:00Z`) / 86_400_000

/**
 * The name for a day, drawn at random but the same on every device. Every round of days takes one name from each book, in
 * a new order, so that a short list is met as often as a long one. No name of a book returns before all its others.
 */
export function nameOfDay(day: Day): DailyName {
  const days = dayNumber(day)
  const round = Math.floor(days / books.length)
  const which = orderIn(round)[days - round * books.length]!
  const book = books[which]!
  const pass = Math.floor(round / book.length)
  return book[shuffled(book.length, pass * books.length + which + 1_000_000)[round - pass * book.length]!]!()
}
