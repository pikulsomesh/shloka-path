import { books } from '../books/list'
import { about as festivals } from '../festivals/about'
import { hasAbout, loadAbout } from '../about/about'
import { books } from '../books/list'
import { t } from '../lib/labels'
import { names, texts, type Text } from '../lib/text'
import { loadThemes, type Theme } from '../names/themes'
import { lessons } from '../sounds/lessons'
import { loadStories, type Story } from '../stories/stories'
import { sayName } from '../books/words'
import { bookWords, pages, textWords } from './pages'
import type { Place } from './find'

/** What is loaded the first time that somebody searches, because it is large. */
export interface Library {
  stories: Story[]
  themes: Theme[]
  /** The pages on the story behind a text. */
  backgrounds: { text: Pick<Text, 'id' | 'title' | 'name'>; claims: string[] }[]
}

export async function loadLibrary(): Promise<Library> {
  const [{ stories }, { themes }, ...backgrounds] = await Promise.all([
    loadStories(),
    loadThemes(),
    ...[...texts, ...books.filter(({ division }) => !division).map((book) => ({ ...book, name: book.title }))].filter(({ id }) => hasAbout(id)).map(async (text) => {
      const about = await loadAbout(text.id)!
      return { text, claims: [...about.text, ...about.later].flatMap(({ claims }) => claims.map((claim) => claim.text)) }
    }),
  ])
  return { stories, themes, backgrounds }
}

const list = (words = ''): string[] => words.split(',').map((word) => word.trim()).filter(Boolean)

/** An English label is found by its own words and by those of its translation. */
const both = (english: string): string[] => [...new Set([t(english), english])]

/** Everything but the verses and names. Where two match equally well, the one that stands first here comes first. */
export function placesToFind(library?: Library): Place[] {
  const text = { kind: t('Text'), kindWords: 'text, stotra, stotram, hymn' }
  const story = { kind: t('Story'), kindWords: 'story, tale, katha, kahani', english: true }
  const prayer = { kind: t('Prayer'), kindWords: 'prayer, prarthana' }
  const page = { kind: t('Page'), kindWords: 'page' }
  const theme = { kind: t('Theme'), kindWords: 'theme, names' }
  const lesson = { kind: t('Lesson'), kindWords: 'lesson, course, learn', english: true }
  const festival = { kind: t('Festival'), kindWords: 'festival, date, day' }

  return [
    ...texts.map((own): Place => ({
      ...text, href: own.id === 'prayers' ? '#/prayers' : `#/read/${own.verses[0]!.id}`, text: own.id,
      titles: [...new Set([own.title, own.name])], words: [own.id, own.sections[0]!.name, ...list(textWords[own.id])],
    })),
    ...books.map(({ id, division, title, about, href }): Place => {
      const words = bookWords[division ? `${id}/${division}` : id]
      return { kind: t('Book'), kindWords: 'book, text', href, titles: [...new Set([sayName(title), title])], about: t(about), words: [id, ...list(words)] }
    }),
    ...pages.map(({ href, title, about, words }): Place => ({ ...page, href, titles: both(title), about: about && t(about), words: list(words) })),
    // The first part of a text opens where the text does.
    ...texts.flatMap((own) =>
      own.sections.filter(({ id, name }, i) => id !== 'colophon' && name !== own.name && (i > 0 || own.id === 'prayers')).map((section): Place => ({
        ...(own.id === 'prayers' ? prayer : text),
        href: own.id === 'prayers' ? `#/prayers/${section.id}` : `#/read/${section.verses[0]!.id}`,
        titles: [...new Set([section.title, section.name])], about: own.title, words: [], of: [own.name, own.id, ...list(textWords[own.id])],
      })),
    ),
    ...(library?.themes ?? []).map(({ id, title, about }): Place => ({ ...theme, href: `#/names/${id}`, titles: both(title), about: t(about), words: [] })),
    ...Object.entries(festivals).map(([id, { title, marks }]): Place => ({ ...festival, href: `#/festivals/${id}`, titles: both(title), about: t(marks), words: [] })),
    ...lessons.map(({ id, title, about, parts }): Place => ({
      ...lesson, href: `#/sounds/${id}`, titles: [title], about, words: [], body: parts.flatMap((part) => [part.title ?? '', ...part.text, ...(part.list ?? [])]),
    })),
    ...(library?.stories ?? []).map((own): Place => ({
      ...story, href: `#/stories/${own.id}`, titles: [own.title], words: own.names.map((n) => names[n - 1]!.roman), body: own.text,
    })),
    ...(library?.backgrounds ?? []).map(({ text: own, claims }): Place => ({
      ...story, english: false, href: `#/about/${own.id}`, titles: [t`The story behind ${own.title}`, `The story behind ${own.name}`],
      words: [`history of ${own.name}`, 'background, author, who wrote it, origin'].flatMap(list), body: claims,
    })),
  ]
}
