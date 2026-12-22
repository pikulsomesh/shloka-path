import type { TextLanguage } from '../../content/types'
import { textLanguages } from '../lib/text-language'
import { looseKey, TAMIL, tamilKey, typedKeys } from '../reader/search'
import { filesOf } from '../meanings/files'
import { languages, type Language } from '../meanings/languages'
import { canBeMade, modes, type Book, type Mode } from './catalog'
import { deities, kinds, type Deity, type LibraryKind } from './filing'

/** The groups of choices. Within a group any choice will do, and every group must fit. */
export interface Choices {
  mine: ('favourites' | 'opened')[]
  kind: LibraryKind[]
  deity: Deity[]
  language: TextLanguage[]
  sound: ('ready' | 'made' | 'none')[]
  meanings: Language[]
}
export type Group = keyof Choices
export const groups = ['mine', 'kind', 'deity', 'language', 'sound', 'meanings'] as const satisfies Group[]

/** The choices of each group, in the order they are shown. */
// labels
const own = { favourites: 'Favourites', opened: 'My books', ready: 'Chanting ready', made: 'Can be made on this device', none: 'No chanting yet' }
export const options: Record<Group, Record<string, string>> = {
  mine: { favourites: own.favourites, opened: own.opened },
  kind: kinds,
  deity: deities,
  language: textLanguages,
  sound: { ready: own.ready, made: own.made, none: own.none },
  meanings: Object.fromEntries(Object.entries(languages).map(([id, { name }]) => [id, name])),
}

export type Order = 'first' | 'title' | 'short'
const orders: Order[] = ['first', 'title', 'short']

/** Everything chosen in the Library. It is kept in the address, so that Back and links find it again. */
export interface View {
  choices: Choices
  order: Order
  query: string
  /** The way of using a book that somebody came to choose one for. */
  mode?: Mode
}

const none = (): Choices => ({ mine: [], kind: [], deity: [], language: [], sound: [], meanings: [] })
export const everything = (): View => ({ choices: none(), order: 'first', query: '' })

/** Reads #/library/kind=puranas,epics/language=or/for=listen. Whatever it does not know is left out. */
export function readView(rest: string[]): View {
  const view = everything()
  for (const part of rest) {
    const at = part.indexOf('=')
    const [key, value] = [part.slice(0, at), part.slice(at + 1)]
    if (key === 'for' && Object.hasOwn(modes, value)) view.mode = value as Mode
    else if (key === 'order' && orders.includes(value as Order)) view.order = value as Order
    else if (key === 'find') view.query = value
    else if (groups.includes(key as Group)) (view.choices as Record<Group, string[]>)[key as Group] = value.split(',').filter((choice) => Object.hasOwn(options[key as Group], choice))
  }
  return view
}

export function addressFor({ choices, order, query, mode }: View): string {
  const parts = [
    mode && `for=${mode}`,
    ...groups.map((group) => choices[group].length && `${group}=${choices[group].join(',')}`),
    order !== 'first' && `order=${order}`,
    query.trim() && `find=${encodeURIComponent(query.trim())}`,
  ]
  return ['#/library', ...parts.filter(Boolean)].join('/')
}

/** What the reader did with the books, which the books themselves do not know. */
export interface Mine {
  favourites: ReadonlySet<string>
  opened: ReadonlySet<string>
}

const others = (Object.keys(languages) as Language[]).filter((language) => language !== 'en')
const translated = new Map(others.map((language) => [language, new Set(filesOf(language).map(([id]) => id))]))

/** Every meaning is in English, and those of the short texts are in more languages. */
const meaningsIn = ({ meanings, text }: Book): Language[] =>
  meanings ? ['en', ...others.filter((language) => text && translated.get(language)!.has(text.id))] : []

const values: Record<Group, (book: Book, mine: Mine) => readonly string[]> = {
  mine: ({ id }, { favourites, opened }) => [...(favourites.has(id) ? ['favourites'] : []), ...(opened.has(id) ? ['opened'] : [])],
  kind: ({ kind }) => [kind],
  deity: ({ deity }) => (deity ? [deity] : []),
  language: ({ language }) => [language],
  sound: (book) => {
    const ways = [...(book.sound.heard > 0 ? ['ready'] : []), ...(canBeMade(book) ? ['made'] : [])]
    return ways.length ? ways : ['none']
  },
  meanings: meaningsIn,
}

const fits = (book: Book, choices: Choices, mine: Mine, except?: Group): boolean =>
  groups.every((group) => group === except || choices[group].length === 0 || values[group](book, mine).some((value) => (choices[group] as string[]).includes(value)))

/** Titles are found without accents, in any script, and by their other names. */
function named(book: Book, query: string): boolean {
  if (!query.trim()) return true
  const key = TAMIL.test(query) ? tamilKey : looseKey
  const typed = TAMIL.test(query) ? [tamilKey(query)] : typedKeys(query)
  const known = [book.title, book.name, ...book.words.split(',')].map((word) => key(word))
  if (typed.length === 0) return known.some((word) => word.startsWith(key(query))) // One letter so far.
  return typed.some((part) => known.some((word) => word.includes(part)))
}

/** The key takes away accents, so that Śiva stands under S. */
const titleKey = ({ title }: Book) => title.normalize('NFD').replace(/\p{M}/gu, '')
const sorted: Record<Order, (books: Book[]) => Book[]> = {
  first: (books) => books,
  title: (books) => books.toSorted((a, b) => titleKey(a).localeCompare(titleKey(b))),
  short: (books) => books.toSorted((a, b) => a.size - b.size),
}

export const found = (books: Book[], { choices, order, query }: View, mine: Mine): Book[] =>
  sorted[order](books.filter((book) => fits(book, choices, mine) && named(book, query)))

/** How many books each choice of a group would give, with the choices of the other groups as they are. */
export function countIn(group: Group, books: Book[], { choices, query }: View, mine: Mine): Map<string, number> {
  const counts = new Map<string, number>()
  for (const book of books) {
    if (!fits(book, choices, mine, group) || !named(book, query)) continue
    for (const value of values[group](book, mine)) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}
