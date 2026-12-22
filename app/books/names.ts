import { t } from '../lib/labels'
import { sayName } from './words'
import type { Chapter, Division } from '../../content/books.types'

/** What a chapter is called: its own name, such as "Dohas 1 to 10", or else its number. The only chapter of a part goes by the name of the part. */
export const chapterName = (chapter: Chapter, division?: Division): string => {
  const part = division && sayName(division.title)
  if (chapter.name) return part && division.title !== chapter.name ? `${part}, ${sayName(chapter.name)}` : sayName(chapter.name)
  if (part && division.chapters.length === 1) return part
  if (!part) return t`Chapter ${chapter.id}`
  // The two numbers stay apart in "Book 10, chapter 5".
  return /\d$/.test(division.title) ? t`${part}, chapter ${chapter.id}` : `${part} ${chapter.id}`
}

// labels
const KINDS: Record<string, string> = {
  chaupai: 'Chaupāī', doha: 'Dohā', soratha: 'Soraṭhā', chhand: 'Chhand', shloka: 'Shloka', refrain: 'refrain',
}
/** The kind of verse as the reader sees it. */
export const kindName = (kind: string): string => sayName(KINDS[kind] ?? kind)
