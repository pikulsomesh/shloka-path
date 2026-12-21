import type { Name, Verse, Word } from '../../content/types'
import nameList from '../../content/vsn/names.json'
import verseList from '../../content/vsn/name-verses.json'

export const verses = verseList as Verse[]
const names = nameList as Name[]

export const nameOf = (word: Word): Name | undefined => (word.name ? names[word.name - 1] : undefined)

const ISSUES = 'https://github.com/pikulsomesh/shloka-path/issues/new'

/** Opens a GitHub issue with the details already filled in. */
export function reportLink(verse: Verse, line: number, words: Word[]): string {
  const about = words.map((word) => word.form).join(', ')
  const body = [
    `Verse: ${verse.number} (${verse.id}), line ${line + 1}`,
    `Printed: ${verse.lines[line]!.printed}`,
    `Easy to say: ${verse.lines[line]!.easy}`,
    ...words.map((word) => `By meaning: ${word.name ? `${word.name} ` : ''}${word.form} = ${word.parts.join(' + ')}`),
    '',
    'What looks wrong, and what should it be?',
    '',
  ].join('\n')
  return `${ISSUES}?${new URLSearchParams({ title: `Verse ${verse.number}: ${about}`, body })}`
}
