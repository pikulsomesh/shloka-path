import type { Commentary, Name, Part, TextInfo, Verse, Word } from '../../content/types'
import nameList from '../../content/texts/vsn/names.data.json?short'

export interface Section {
  id: string
  title: string
  verses: Verse[]
}

export interface Text extends TextInfo {
  sections: Section[]
  /** Every verse in reading order. */
  verses: Verse[]
}

const infos = import.meta.glob<TextInfo>('../../content/texts/*/text.json', { eager: true, import: 'default' })
const parts = import.meta.glob<Part>(
  ['../../content/texts/*/*.json', '!../../content/texts/*/text.json', '!../../content/texts/*/*.data.json'],
  { eager: true, import: 'default' },
)

/** Every text, found from the files under content/texts. */
export const texts: Text[] = Object.entries(infos)
  .map(([path, info]) => {
    const folder = path.slice(0, path.lastIndexOf('/') + 1)
    const sections: Section[] = []
    for (const file of Object.keys(parts).filter((name) => name.startsWith(folder)).sort()) {
      const part = parts[file]!
      const last = sections.at(-1)
      if (last?.id === part.section) last.verses.push(...part.verses)
      else sections.push({ id: part.section, title: part.title, verses: [...part.verses] })
    }
    return { ...info, sections, verses: sections.flatMap((section) => section.verses) }
  })
  .sort((a, b) => a.order - b.order)

const byId = new Map(texts.flatMap((text) => text.verses.map((verse) => [verse.id, { verse, text }] as const)))

export const findVerse = (id: string): { verse: Verse; text: Text } | undefined => byId.get(id)

export const names = nameList
export const nameOf = (word: Word): Name | undefined => (word.name ? names[word.name - 1] : undefined)

let commentaries: Promise<Commentary[]> | undefined

/** The commentary on a name. It is large, so it is loaded the first time somebody opens a name. */
export async function commentaryOn(name: Name): Promise<Commentary> {
  commentaries ??= import('../../content/texts/vsn/names.data.json?commentary').then((file) => file.default)
  try {
    return (await commentaries)[name.n - 1] ?? {}
  } catch (error) {
    commentaries = undefined // So that the next name tries again.
    throw error
  }
}

/** "Verse 7", or the section title for a verse with no number. */
export const verseTitle = (verse: Verse, section: Section): string => (verse.number ? `Verse ${verse.number}` : section.title)

const ISSUES = 'https://github.com/pikulsomesh/shloka-path/issues/new'

/** Opens a GitHub issue with the details already filled in. */
export function reportLink(verse: Verse, line: number, words: Word[]): string {
  const about = words.map((word) => word.form).join(', ')
  const body = [
    `Verse: ${verse.id}, line ${line + 1}`,
    `Printed: ${verse.lines[line]!.printed}`,
    `Easy to say: ${verse.lines[line]!.easy}`,
    ...words.map((word) => `By meaning: ${word.name ? `${word.name} ` : ''}${word.form} = ${word.parts.join(' + ')}`),
    '',
    'What looks wrong, and what should it be?',
    '',
  ].join('\n')
  return `${ISSUES}?${new URLSearchParams({ title: `${verse.id}: ${about}`, body })}`
}
