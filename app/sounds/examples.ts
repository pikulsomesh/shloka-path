import type { Line, Verse, Word } from '../../content/types'
import { t } from '../lib/labels'
import { findVerse, nameOf } from '../lib/text'

/** A word of a verse, named by its form on its own. */
export interface WordRef {
  verse: string
  form: string
}

/** Two neighbours in a verse, named by the first of them. */
export interface MeetingRef {
  verse: string
  first: string
  /** What the two become together. The second still ends as it does alone. */
  result: string
}

const find = (id: string): Verse => {
  const found = findVerse(id)
  if (!found) throw new Error(`There is no verse ${id}`)
  return found.verse
}

function place({ verse, form }: WordRef): { verse: Verse; line: Line; index: number } {
  const whole = find(verse)
  for (const line of whole.lines) {
    const index = line.words.findIndex((word) => word.form === form)
    if (index >= 0) return { verse: whole, line, index }
  }
  throw new Error(`${form} is not in ${verse}`)
}

const meaningOf = (word: Word) => nameOf(word)?.meaning ?? word.meaning
/** Opens the word in its verse. */
const addressOf = (verse: string, word: Word) => `#/read/${verse}${word.name ? `/${word.name}` : ''}`

export interface Example {
  form: string
  meaning?: string
  /** "Verse 41" */
  where: string
  href: string
}

export function wordExample(ref: WordRef): Example {
  const { verse, line, index } = place(ref)
  const word = line.words[index]!
  return { form: word.form, meaning: meaningOf(word), where: t`Verse ${verse.number}`, href: addressOf(ref.verse, word) }
}

export interface Change {
  /** What meets, each on its own. */
  parts: string[]
  result: string
  /** The rule as the text records it, or nothing where the sounds simply meet. */
  rule?: string
  where: string
  href: string
}

/** Two words of a verse, and what they become next to each other. */
export function meeting({ verse, first, result }: MeetingRef): Change {
  const { verse: whole, line, index } = place({ verse, form: first })
  const [one, two] = [line.words[index]!, line.words[index + 1]]
  if (!two) throw new Error(`Nothing follows ${first} in ${verse}`)
  return {
    parts: [one.form, two.form],
    result,
    ...(two.join && { rule: two.join }),
    where: t`Verse ${whole.number}`,
    href: addressOf(verse, two),
  }
}

/** One name and the parts inside it. */
export function inside(ref: WordRef): Change {
  const { verse, line, index } = place(ref)
  const word = line.words[index]!
  return {
    parts: word.parts,
    result: word.form,
    ...(word.inside && { rule: word.inside.join('; ') }),
    where: t`Verse ${verse.number}`,
    href: addressOf(ref.verse, word),
  }
}

export const lineOf = (verse: string, line: number): { verse: Verse; line: Line } => ({ verse: find(verse), line: find(verse).lines[line]! })

/** The name verses, whose lines all have the same beat. */
export const names = (n: number) => `vsn-names-${n}`
