import type { Line } from '../../content/types'
import { buildCatalog, clipsOf, type PlayerItem, type PlayerVerse } from '../player/catalog'
import type { ClipList } from '../player/clips'
import { findTimes } from '../player/source'
import { t } from '../lib/labels'
import { clipVerse, namesOf } from './clips'
import type { PackedChapter } from './types'

/** The chanting of the long books, fetched when a chapter of one is opened. */
const files = import.meta.glob<Record<string, ClipList>>('../../content/audio/clips.json', { import: 'default', query: '?books' })

const shown = new WeakMap<PackedChapter[number], Line[]>()
/** The lines of a block as the page shows them. Always the same objects, because the line being heard is found by them. */
export function linesOf(block: PackedChapter[number]): Line[] {
  let lines = shown.get(block)
  if (!lines) shown.set(block, (lines = block.lines.map((line) => ({ printed: line, easy: line, words: [] }))))
  return lines
}

export interface Place {
  book: string
  title: string
  /** How many divisions the book has. */
  divisions: number
  division: string
  chapter: string
  section: string
}

/** What can be heard of a chapter: for each verse with chanting, its place among the blocks and what the player needs. */
export async function chantingOf(place: Place, blocks: PackedChapter): Promise<{ block: number; item: PlayerItem }[]> {
  const all = await Promise.all(Object.values(files).map((load) => load()))
  const list = all.find((books) => books[place.book])?.[place.book]
  if (!list) return []
  const at = new Map<string, number>()
  const verses = namesOf(blocks).flatMap((name, i): PlayerVerse[] => {
    const id = name && clipVerse(place.book, place.divisions, place.division, place.chapter, name)
    if (!id || !list[id]) return []
    const block = blocks[i]!
    at.set(id, i)
    return [{
      id,
      get label() { return block.number ? t`Verse ${block.number}` : block.prose ? t('Closing line') : t('Verse without a number') },
      text: { id: place.book, title: place.title },
      sectionId: `${place.book}-${place.division}-${place.chapter}`,
      section: place.section,
      lines: linesOf(block),
      audioReview: 'unreviewed',
      href: `#/book/${place.book}/${place.division}/${place.chapter}/${block.number ?? `x${i}`}`,
    }]
  })
  if (!verses.length) return []
  const clips = clipsOf(Object.fromEntries(verses.map(({ id }) => [id, list[id]!])))
  return buildCatalog(verses, clips, findTimes).items.map((item) => ({ block: at.get(item.verse.id)!, item }))
}
