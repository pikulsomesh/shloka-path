import type { Line, Verse } from '../../content/types'
import { findText, findVerse, texts, verseTitle } from '../lib/text'
import { inText } from '../lib/titles'
import { isKnown, type SavedEvent, type WordKey } from './format'
import { levels, nextLesson, verseOf, versesDone, wordsOf, type Lesson, type Level, type StepsDone } from './path'
import { t } from '../lib/labels'

export interface TitledLevel extends Level<Verse> {
  title: string
  /** The title under a heading that already names the text. */
  short: string
  /** The text that the level is part of. */
  textId: string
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
      textId: text.id,
      get short() { return short() },
      get title() { return level.number ? inText(text, short()) : short() },
    }
  })
})

export const titleOf = (verse: Verse): string => titles.get(verse.id)?.() ?? verse.id

/** The title on a page that already names the text. */
export const shortTitleOf = (verse: Verse): string => (verse.number ? t`Verse ${verse.number}` : titleOf(verse))

const inOrder = path.flatMap((level) => level.verses)
const byId = new Map(inOrder.map((verse) => [verse.id, verse]))

export const lessonFor = (id: string | undefined): Verse | undefined => (id ? byId.get(id) : undefined)
export const levelOf = (verse: Verse): TitledLevel | undefined => path.find((level) => level.verses.includes(verse))
export const verseAfter = (verse: Verse): Verse | undefined => inOrder[inOrder.indexOf(verse) + 1]

/** Whether the app can listen to somebody chanting this verse. It only knows Sanskrit. */
export const canCheck = (verse: Verse): boolean => findText(levelOf(verse)?.textId)?.language === 'sa'

export const levelsOf = (textId: string): TitledLevel[] => path.filter((level) => level.textId === textId)

export const versesIn = (textId: string): Verse[] => levelsOf(textId).flatMap((level) => level.verses)

/** How many verses of a text have all four steps done. */
export const doneIn = (textId: string, done: StepsDone): number => levelsOf(textId).reduce((sum, level) => sum + versesDone(done, level), 0)

/** The text of the newest try at a verse, or the first text before anything is practised. */
export function practisedLast(events: readonly SavedEvent[]): string {
  let newest = { at: 0, text: texts[0]!.id }
  for (const event of events) {
    if (!isKnown(event) || event.kind !== 'step' || event.at < newest.at) continue
    const text = findVerse(event.verse)?.text.id
    if (text) newest = { at: event.at, text }
  }
  return newest.text
}

/** The next lesson in this text, and once the text is done, the next one anywhere. */
export const nextLessonIn = (textId: string, done: StepsDone): Lesson<Verse> | null => nextLesson(levelsOf(textId), done) ?? nextLesson(path, done)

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
