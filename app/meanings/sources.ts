import type { Name, Verse, Word } from '../../content/types'
import { findVerse, nameOf, namesOf, texts } from '../lib/text'

/** Which English string is meant. Words are found by their form in any text, because their meaning goes with it. */
export type Source =
  | { kind: 'verses' | 'names'; text: string; key: string; field: Field }
  | { kind: 'words'; form: string }
type Field = 'simple' | 'meaning' | 'explanation' | 'uncertain'

export const verseSource = (verse: Verse, field: Field = 'meaning'): Source =>
  ({ kind: 'verses', text: findVerse(verse.id)?.text.id ?? '', key: verse.id, field })

export const nameSource = (name: Name, field: Field = 'meaning'): Source =>
  ({ kind: 'names', text: texts.find(({ id }) => namesOf(id)[name.n - 1] === name)?.id ?? '', key: String(name.n), field })

/** For the other reading of a name. */
export const otherSource = (name: Name): Source => {
  const source = nameSource(name)
  return source.kind === 'names' ? { ...source, key: `${name.n}-other` } : source
}

export const sourceOf = (word: Word): Source => {
  const name = nameOf(word)
  return name ? nameSource(name) : { kind: 'words', form: word.form }
}
