import type { TextLanguage } from '../../content/types'
import filed from '../../content/library.json'
import { books as longBooks } from '../books/list'
import { sayName } from '../books/words'
import { t } from '../lib/labels'
import { texts, type Text } from '../lib/text'
import { soundOf } from '../player/catalog'
import { catalog } from '../player/source'
import { bookWords, textWords } from '../reader/pages'
import { canChant } from '../device-voice/can-chant'
import { deviceVoice } from '../device-voice/device-voice.svelte'
import { kindOf, type Filing } from './filing'

/** The ways to use a book. The key is also the page it opens. */
// labels
export const modes = { read: 'Read', listen: 'Listen', practise: 'Practise', 'by-heart': 'Learn by heart' } as const
export type Mode = keyof typeof modes

/** One book in the Library: a text that comes with the app, a long book, or a part of one that is offered by itself. */
export interface Book extends Filing {
  /** "text/<id>", "book/<id>" or "book/<id>/<division>". Favourites are kept under it, so it must never change. */
  id: string
  title: string
  /** The title as the file has it, whatever language the menus are in. */
  name: string
  /** Other words people look for it by. */
  words: string
  language: TextLanguage
  /** How long it is, for sorting. A long book has no count of verses here, so its size stands in. */
  size: number
  verses?: number
  chapters?: number
  /** Where each way of using it leads. A way it does not have is missing. */
  opens: Partial<Record<Mode, string>>
  /** Lines that can be heard, of all its lines. */
  sound: { heard: number; all: number }
  text?: Text
}

// A glob, unlike an import, allows for the file not being there yet.
const recorded = Object.values(import.meta.glob<Record<string, [heard: number, all: number]>>('../../content/audio/clips.json', { import: 'default', query: '?counts', eager: true }))[0] ?? {}

const filing = (id: string): Partial<Filing> => (filed as Record<string, Filing>)[id] ?? {}

/** A text with chapters on their own pages would count as thousands of verses here, about 120 bytes each. */
const BYTES_IN_VERSE = 120

function fromText(text: Text): Book {
  const id = `text/${text.id}`
  // Counted when it is shown. Counting for every text would hold up the first page.
  let counted: Book['sound'] | undefined
  const sound = () => (counted ??= soundOf(catalog, text.id))
  return {
    kind: kindOf[text.kind],
    ...filing(id),
    id,
    get title() { return text.title },
    name: text.name,
    words: `${text.id}, ${textWords[text.id] ?? ''}`,
    language: text.language,
    size: text.verses.length,
    verses: text.verses.length,
    get opens() { return {
      read: `#/read/text/${text.id}`,
      ...((sound().heard > 0 || (deviceVoice.on && canChant(id, text.language))) && { listen: `#/listen/text/${text.id}` }),
      practise: `#/practise/text/${text.id}`,
      'by-heart': `#/by-heart/text/${text.id}`,
    } },
    get sound() { return sound() },
    meanings: 'all',
    text,
  }
}

function fromLongBook({ id: own, division, title, about, language, chapters, bytes, href }: (typeof longBooks)[number]): Book {
  const id = `book/${own}${division ? `/${division}` : ''}`
  // The clips are counted for whole books, so a part that is offered by itself has no count.
  const [heard, lines] = (!division && recorded[own]) || [0, 0]
  const file = { kind: 'puranas' as const, ...filing(`book/${own}`), ...filing(id) }
  return {
    ...file,
    id,
    get title() { return sayName(title) },
    name: title,
    about,
    words: `${own}, ${bookWords[division ? `${own}/${division}` : own] ?? ''}`,
    language: language as TextLanguage,
    size: Math.round(bytes / BYTES_IN_VERSE),
    chapters,
    // A long book is heard where it is read: each chapter has its own play buttons.
    opens: { read: href, ...(heard > 0 && { listen: href }) },
    sound: { heard, all: lines },
  }
}

/** The ones for a new reader first, then the short texts, then the long books, each in their own order. */
const all = [...texts.map(fromText), ...longBooks.map(fromLongBook)]
export const books: Book[] = [...all.filter(({ first }) => first), ...all.filter(({ first }) => !first)]

const byId = new Map(books.map((book) => [book.id, book]))
export const findBook = (id: string): Book | undefined => byId.get(id)

/** Where a tap on the title leads: the way that was asked for, or else reading. */
export const addressOf = (book: Book, mode: Mode = 'read'): string => book.opens[mode] ?? book.opens.read!

/** The computer voice on this device can chant what has no recording. */
export const canBeMade = ({ id, language, sound: { heard, all } }: Book): boolean => deviceVoice.possible && canChant(id.split('/').slice(0, 2).join('/'), language) && (heard < all || all === 0)

/** Whether a book can be heard, in a few words. */
export function soundNote(book: Book): string {
  const { heard, all } = book.sound
  if (canBeMade(book) && heard === 0) return deviceVoice.on ? t('Made on this device') : t('Can be made on this device')
  if (catalog.placeholder || heard === 0) return t('No chanting yet')
  if (heard === all) return t('Chanting ready')
  return all - heard === 1 ? t('Chanting ready, 1 line missing') : t`Chanting ready, ${all - heard} lines missing`
}

export function lengthOf({ verses, chapters = 0 }: Book): string {
  if (verses) return verses === 1 ? t('1 verse') : t`${verses} verses`
  return chapters === 1 ? t('1 chapter') : t`${chapters} chapters`
}

/** What a book has besides its text. */
export function helpOf({ text, meanings }: Book): string {
  if (text) return t('Word breaks and meanings')
  if (meanings === 'all') return t('With meanings')
  return meanings === 'some' ? t('Meanings for some chapters') : t('The text only')
}

/** True while no person has approved the word breaks of any book. */
export const allUnreviewed = texts.every(({ verses }) => verses.some(({ review }) => review.breaks !== 'approved'))
