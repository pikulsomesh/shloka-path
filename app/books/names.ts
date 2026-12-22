import { t } from '../lib/labels'
import type { Chapter, Division } from '../../content/books.types'

/** What a chapter is called: its own name, such as "Dohas 1 to 10", or else its number. The only chapter of a part goes by the name of the part. */
export const chapterName = (chapter: Chapter, division?: Division): string => {
  if (chapter.name) return division && division.title !== chapter.name ? `${division.title}, ${chapter.name}` : chapter.name
  if (division?.chapters.length === 1) return division.title
  if (!division) return t`Chapter ${chapter.id}`
  // The two numbers stay apart in "Book 10, chapter 5".
  return /\d$/.test(division.title) ? t`${division.title}, chapter ${chapter.id}` : `${division.title} ${chapter.id}`
}

const KINDS: Record<string, string> = { chaupai: 'Chaupāī', doha: 'Dohā', soratha: 'Soraṭhā', chhand: 'Chhand', shloka: 'Shloka' }
/** The kind of verse as the reader sees it. */
export const kindName = (kind: string): string => KINDS[kind] ?? kind
