import record from '../../content/review/decisions.json?raw'
import { fetchAll } from '../lib/chapters'
import { loadWords } from '../lib/late-words'
import { meaningsOf } from '../lib/meanings'
import { findVerse, texts, verseTitle } from '../lib/text'
import { readReviewFile, type Clip, type Comparison, type Content, type Item } from './model'

// The audio lists are optional: until they exist there are no recordings to review.
const clipFiles = import.meta.glob<Clip[]>('../../content/audio/clips.json', { import: 'clips' })
const comparisonFiles = import.meta.glob<Comparison[]>('../../content/audio/comparisons.json', { eager: true, import: 'comparisons' })

/** The meanings are files of their own, so they are fetched here. */
export async function loadContent(): Promise<Content> {
  await Promise.all([fetchAll(), loadWords()])
  const meanings = await Promise.all(texts.map(async ({ id }) => [id, await meaningsOf(id)] as const))
  return {
    verses: texts.flatMap((text) => text.verses),
    clips: (await Promise.all(Object.values(clipFiles).map((load) => load()))).flat(),
    comparisons: Object.values(comparisonFiles).flat(),
    meanings: Object.fromEntries(meanings),
  }
}
export const recorded = readReviewFile(record)

const titles = new Map(texts.flatMap((text) => text.sections.flatMap((section) => section.verses.map((verse) => [verse.id, verseTitle(verse, section)] as const))))

export function placeOf(item: Item): string {
  const verse = titles.get(item.verse) ?? item.verse
  if (item.kind === 'voice') return verse
  if (item.kind === 'sense') return item.name === undefined ? verse : `Name ${item.name}, in ${verse[0]!.toLowerCase()}${verse.slice(1)}`
  return item.line === 'speaker' ? `${verse}, who speaks` : `${verse}, line ${item.line}`
}

export const textOf = (item: Item) => findVerse(item.verse)?.text
