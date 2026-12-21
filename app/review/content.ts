import record from '../../content/review/decisions.json?raw'
import { texts, verseTitle } from '../lib/text'
import { readReviewFile, type Clip, type Comparison, type Content, type Item } from './model'

// The audio lists are optional: until they exist there are no recordings to review.
const clipFiles = import.meta.glob<Clip[]>('../../content/audio/clips.json', { eager: true, import: 'clips' })
const comparisonFiles = import.meta.glob<Comparison[]>('../../content/audio/comparisons.json', { eager: true, import: 'comparisons' })

export const content: Content = {
  verses: texts.flatMap((text) => text.verses),
  clips: Object.values(clipFiles).flat(),
  comparisons: Object.values(comparisonFiles).flat(),
}
export const recorded = readReviewFile(record)

const titles = new Map(texts.flatMap((text) => text.sections.flatMap((section) => section.verses.map((verse) => [verse.id, verseTitle(verse, section)] as const))))

export function placeOf(item: Item): string {
  const verse = titles.get(item.verse) ?? item.verse
  if (item.kind === 'voice') return verse
  return item.line === 'speaker' ? `${verse}, who speaks` : `${verse}, line ${item.line}`
}
