import record from '../../content/review/decisions.json?raw'
import { fetchAll } from '../lib/chapters'
import { meaningsOf } from '../lib/meanings'
import { findVerse, texts, verseTitle } from '../lib/text'
import type { ClipFiles } from '../player/clips'
import { readReviewFile, type Clip, type Comparison, type Content, type Item } from './model'

// The audio lists are optional: until they exist there are no recordings to review.
// The whole list is far too large for the app, so tools/clips.ts makes two parts of it.
const playable = import.meta.glob<ClipFiles>('../../content/audio/clips.json', { import: 'default', query: '?files' })
const rest = import.meta.glob<Clip[]>('../../content/audio/clips.json', { import: 'default', query: '?rest' })
const comparisonFiles = import.meta.glob<Comparison[]>('../../content/audio/comparisons.json', { eager: true, import: 'comparisons' })

/** Every clip that has been made. The id of a clip is its verse and the number of its line. */
async function loadClips(): Promise<Clip[]> {
  const [lists, others] = await Promise.all([Promise.all(Object.values(playable).map((load) => load())), Promise.all(Object.values(rest).map((load) => load()))])
  const good = lists.flatMap((works) => Object.values(works).flat()).map(([id, , sha256]): Clip => {
    const end = id.lastIndexOf('-')
    return { id, verse: id.slice(0, end), line: Number(id.slice(end + 1)) - 1, src: `audio/${id}.mp3`, sha256, screen: { result: 'pass' } }
  })
  return [...good, ...others.flat()]
}

/** The meanings are files of their own, so they are fetched here. */
export async function loadContent(): Promise<Content> {
  await fetchAll()
  const meanings = await Promise.all(texts.map(async ({ id }) => [id, await meaningsOf(id)] as const))
  return {
    verses: texts.flatMap((text) => text.verses),
    clips: await loadClips(),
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
