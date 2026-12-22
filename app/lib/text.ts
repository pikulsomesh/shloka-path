import type { Commentary, Name, Part, TextInfo, Verse, Word } from '../../content/types'
import { versesOf, type Outline } from './chapters'
import { t } from './labels'
import { findWords } from './late-words'

export interface Section {
  id: string
  title: string
  /** The title as the file has it, whatever language the menus are in. */
  name: string
  verses: Verse[]
}

export interface Text extends TextInfo {
  sections: Section[]
  /** The title as the file has it, whatever language the menus are in. */
  name: string
  /** Every verse in reading order. */
  verses: Verse[]
}

const infos = import.meta.glob<TextInfo>('../../content/texts/*/text.json', { eager: true, import: 'default' })
const parts = import.meta.glob<Part>(
  ['../../content/texts/*/*.json', '!../../content/texts/*/text.json', '!../../content/texts/*/*.data.json', '!../../content/texts/*/*-chapter.json'],
  { eager: true, import: 'default', query: '?opening' },
)

const outlines = import.meta.glob<Outline>('../../content/texts/*/*-chapter.json', { eager: true, import: 'default', query: '?outline' })
const chapters = import.meta.glob<Part>('../../content/texts/*/*-chapter.json', { import: 'default' })

/** Every text, found from the files under content/texts. Titles are read each time, in the reader's language. */
export const texts: Text[] = Object.entries(infos)
  .map(([path, info]) => {
    const folder = path.slice(0, path.lastIndexOf('/') + 1)
    const sections: Section[] = []
    for (const file of [...Object.keys(parts), ...Object.keys(outlines)].filter((name) => name.startsWith(folder)).sort()) {
      const outline = outlines[file]
      const part = outline ? { ...outline, verses: versesOf(outline, chapters[file]!) } : parts[file]!
      if (!outline) part.verses.forEach(findWords)
      const last = sections.at(-1)
      if (last?.id === part.section) last.verses.push(...part.verses)
      else sections.push({ id: part.section, name: part.title, get title() { return t(part.title) }, verses: [...part.verses] })
    }
    return { ...info, name: info.title, get title() { return t(info.title) }, sections, verses: sections.flatMap((section) => section.verses) }
  })
  .sort((a, b) => a.order - b.order)

/** The number of the song that starts with this verse. */
export const songStarting = ({ verses }: Section, verse: Verse): number | undefined =>
  verse.song !== verses[verses.indexOf(verse) - 1]?.song ? verse.song : undefined

export const findText = (id: string | undefined): Text | undefined => texts.find((text) => text.id === id)

const byId = new Map(texts.flatMap((text) => text.verses.map((verse) => [verse.id, { verse, text }] as const)))

export const findVerse = (id: string): { verse: Verse; text: Text } | undefined => byId.get(id)

/** The text that an address on Read opens: "text" and its id, or one of its verses. */
export const textAt = ([first = '', id]: string[]): Text | undefined => (first === 'text' ? findText(id) : findVerse(first)?.text)

const nameLists = import.meta.glob<Name[]>('../../content/texts/*/names.data.json', { eager: true, import: 'default', query: '?short' })
const commentaryFiles = import.meta.glob<Commentary[]>('../../content/texts/*/names.data.json', { import: 'default', query: '?commentary' })
const nameFile = (textId: string) => `../../content/texts/${textId}/names.data.json`

/** The numbered names of a text, in order. Empty for a text that is not a list of names. */
export const namesOf = (textId: string): Name[] => nameLists[nameFile(textId)] ?? []

/** The names of the Viṣṇu Sahasranāma. */
export const names = namesOf('vsn')

// Each text numbers its names from 1, so a word is looked up in the names of its own text.
const nameOfWord = new Map<Word, Name>()
const textOfName = new Map<Name, string>()
for (const text of texts) {
  const list = namesOf(text.id)
  if (!list.length) continue // Also keeps the words that come late from being fetched before the first page is drawn.
  for (const name of list) textOfName.set(name, text.id)
  for (const verse of text.verses)
    for (const line of verse.lines)
      for (const word of line.words) {
        const name = word.name && list[word.name - 1]
        if (name) nameOfWord.set(word, name)
      }
}

export const nameOf = (word: Word): Name | undefined => nameOfWord.get(word)

/** The id of the text that numbers this name. */
export const textIdOf = (name: Name): string => textOfName.get(name) ?? ''

/** The address of a name's own page: #/name/58 for the Viṣṇu Sahasranāma, and #/name/lsn/58 for another text. */
export const pageOfName = (name: Name): string => (textIdOf(name) === 'vsn' ? `#/name/${name.n}` : `#/name/${textIdOf(name)}/${name.n}`)

const commentaries = new Map<string, Promise<Commentary[]>>()

/** The commentary on a name. It is large, so it is loaded the first time somebody opens a name. */
export async function commentaryOn(name: Name): Promise<Commentary> {
  const textId = textIdOf(name)
  if (!commentaries.has(textId)) commentaries.set(textId, commentaryFiles[nameFile(textId)]?.() ?? Promise.resolve([]))
  try {
    return (await commentaries.get(textId))?.[name.n - 1] ?? {}
  } catch (error) {
    commentaries.delete(textId) // So that the next name tries again.
    throw error
  }
}

/** The number of a verse. In a book of chapters it is "2.47", because each chapter counts from 1. */
const numberIn = (verse: Verse, section: Section): string => {
  const chapter = /^chapter-(\d+)$/.exec(section.id)?.[1]
  return chapter ? `${chapter}.${verse.number}` : `${verse.number}`
}

/** "Verse 7", or the section title for a verse with no number. */
export const verseTitle = (verse: Verse, section: Section): string => (verse.number ? t`Verse ${numberIn(verse, section)}` : section.title)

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
