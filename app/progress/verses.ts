import type { Line, Verse } from '../../content/types'
import { texts, verseTitle } from '../lib/text'
import { inText } from '../lib/titles'
import type { WordKey } from './format'
import { levels, verseOf, wordsOf, type Level } from './path'
import { t } from '../lib/labels'

export interface TitledLevel extends Level<Verse> {
  title: string
  /** The title under a heading that already names the text. */
  short: string
  /** The title of the text that the level is part of. */
  text: string
}

const range = (level: Level<Verse>): string => {
  const first = level.verses[0]?.number
  const last = level.verses.at(-1)?.number
  return first === last ? t`Verse ${first}` : t`Verses ${first} to ${last}`
}

const titles = new Map<string, () => string>()

/** Every level of every text, in the order they are learned. Prose lines are read, not practised. */
export const path: TitledLevel[] = texts.flatMap((text) => {
  for (const section of text.sections) {
    const verses = section.verses.filter((verse) => verse.metre !== 'prose')
    verses.forEach((verse, index) => {
      const place = () => (verses.length > 1 && !verse.number ? t`, ${index + 1} of ${verses.length}` : '')
      titles.set(verse.id, () => inText(text, verseTitle(verse, section) + place()))
    })
  }
  return levels(text.verses.filter((verse) => verse.metre !== 'prose')).map((level) => {
    const section = text.sections.find((each) => each.id === level.section)!
    const short = () => (level.number ? t`Level ${level.number}: ${range(level)}` : section.title)
    // Read each time, so that they follow the reader's language.
    return {
      ...level,
      id: `${text.id}-${level.id}`,
      get text() { return text.title },
      get short() { return short() },
      get title() { return level.number ? inText(text, short()) : short() },
    }
  })
})

export const titleOf = (verse: Verse): string => titles.get(verse.id)?.() ?? verse.id

const inOrder = path.flatMap((level) => level.verses)
const byId = new Map(inOrder.map((verse) => [verse.id, verse]))

export const lessonFor = (id: string | undefined): Verse | undefined => (id ? byId.get(id) : undefined)
export const levelOf = (verse: Verse): TitledLevel | undefined => path.find((level) => level.verses.includes(verse))
export const verseAfter = (verse: Verse): Verse | undefined => inOrder[inOrder.indexOf(verse) + 1]

export interface FoundWord {
  key: WordKey
  verse: Verse
  text: Line
  /** Which printed word of the line it is, counted from 0. */
  at: number
  easy: string
}

/** Finds a saved word in the text, or nothing if the text no longer has it. */
export function findWord(key: WordKey): FoundWord | undefined {
  const verse = byId.get(verseOf(key))
  if (!verse) return
  for (const [line, words] of wordsOf(verse).entries()) {
    const at = words.findIndex((each) => each.key === key)
    if (at >= 0) return { key, verse, text: verse.lines[line]!, at, easy: words[at]!.easy }
  }
}
