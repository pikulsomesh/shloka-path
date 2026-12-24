import type { Chapter } from '../../content/books.types'
import { findVerse } from '../lib/text'

/** The address of a chapter's own text with word breaks and meanings. Undefined while that text is not in the app. */
export const detailedAt = ({ detailed }: Pick<Chapter, 'detailed'>): string | undefined => (detailed && findVerse(`${detailed}-1`) ? `#/read/${detailed}-1` : undefined)
