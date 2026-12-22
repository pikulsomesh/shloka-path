import type { Name, Verse, Word } from '../../content/types'
import { findVerse, nameOf, namesOf, texts } from '../lib/text'

/** Which English string is meant. Words are found by their form in any text, because their meaning goes with it. */
export type Source =
  | { kind: 'verses' | 'names'; text: string; key: string; field: Field }
  | { kind: 'words'; form: string }
/** A string to translate, with its English. */
export type Piece = [source: Source, english: string]
type Field = 'simple' | 'meaning' | 'explanation' | 'uncertain'

export const verseSource = (verse: Verse, field: Field = 'meaning'): Source =>
  ({ kind: 'verses', text: findVerse(verse.id)?.text.id ?? '', key: verse.id, field })

export const nameSource = (name: Name, field: Field = 'meaning'): Source =>
  ({ kind: 'names', text: texts.find(({ id }) => namesOf(id)[name.n - 1] === name)?.id ?? '', key: String(name.n), field })

/** For a story behind a name: its title, its note, or one of its paragraphs, counted from 1. */
export const storySource = (id: string, part: 'title' | 'note' | number): Source =>
  ({ kind: 'verses', text: 'stories', key: `${id}-${part}`, field: 'meaning' })

/** For the other reading of a name. */
export const otherSource = (name: Name): Source => {
  const source = nameSource(name)
  return source.kind === 'names' ? { ...source, key: `${name.n}-other` } : source
}

export const sourceOf = (word: Word): Source => {
  const name = nameOf(word)
  return name ? nameSource(name) : { kind: 'words', form: word.form }
}

/** The meaning of a verse and of its words, as far as there are any. */
export const piecesOf = (verse: Verse): Piece[] => [
  ...(verse.meaning ? [[verseSource(verse), verse.meaning] satisfies Piece] : []),
  ...verse.lines.flatMap(({ words }) => words.flatMap((word): Piece[] => {
    const english = nameOf(word)?.meaning ?? word.meaning
    return english ? [[sourceOf(word), english]] : []
  })),
]
