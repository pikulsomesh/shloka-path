import { namesOf, texts, type Text } from './text'

/**
 * Adds the text's title where verses of several texts are listed together, because every list of names has its own
 * "Verse 7" and "Level 1". The first text keeps the short form, and other texts have section titles of their own.
 */
export const inText = (text: Text, title: string): string => (text !== texts[0] && namesOf(text.id).length > 0 ? `${text.title}, ${title}` : title)
