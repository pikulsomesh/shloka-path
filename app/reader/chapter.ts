import { isFetched } from '../lib/chapters'
import { findText, findVerse, type Section, type Text } from '../lib/text'
import type { Verse } from '../../content/types'
import { lastPlace, placeIn, placeInHistory } from './place'

/** Whether a text is long enough to be fetched, and read, one chapter at a time. */
export const isByChapter = (text: Text): boolean => isFetched(text.verses[0]?.id ?? '')

const sectionOf = (text: Text, id: string | undefined): Section | undefined => {
  const found = id ? findVerse(id) : undefined
  return found?.text === text ? text.sections.find((section) => section.id === found.verse.section) : undefined
}

/** The chapter to open: the one with this verse, or the one the reader was in, or the first. */
export const chapterToOpen = (text: Text, verse?: Verse): Section =>
  sectionOf(text, verse?.id) ?? sectionOf(text, placeInHistory()?.id) ?? sectionOf(text, placeIn(text.id)) ?? sectionOf(text, lastPlace()?.id) ?? text.sections[0]!

/** The verses whose words must be here before the page of an address is drawn. */
export function versesFor({ page, rest }: { page: string; rest: string[] }): string[] {
  const text = page === 'read' && rest[0] === 'text' ? findText(rest[1]) : undefined
  return text ? [chapterToOpen(text).verses[0]!.id] : rest
}
