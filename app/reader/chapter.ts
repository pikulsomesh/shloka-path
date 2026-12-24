import { findText, findVerse, type Section, type Text } from '../lib/text'
import type { Verse } from '../../content/types'
import { lastPlace, placeIn, placeInHistory } from './place'

const sectionOf = (text: Text, id: string | undefined): Section | undefined => {
  const found = id ? findVerse(id) : undefined
  return found?.text === text ? text.sections.find((section) => section.id === found.verse.section) : undefined
}

/** The chapter to open: the one with this verse, or the one the reader was in, or the first. */
export const chapterToOpen = (text: Text, verse?: Verse): Section =>
  sectionOf(text, verse?.id) ?? sectionOf(text, placeInHistory()?.id) ?? sectionOf(text, placeIn(text.id)) ?? sectionOf(text, lastPlace()?.id) ?? text.sections[0]!

/** The verses whose words must be here before the page of an address is drawn. */
export function versesFor({ page, rest }: { page: string; rest: string[] }): string[] {
  const target = findVerse(rest[0] ?? '')
  const text = target?.text ?? (rest[0] === 'text' ? findText(rest[1]) : undefined)
  if (!text) return []
  // A short text comes whole. Its files are few and small.
  if (!text.byChapter) return text.verses.map(({ id }) => id)
  if (page === 'read') return [chapterToOpen(text, target?.verse).verses[0]!.id]
  return target ? [target.verse.id] : []
}
