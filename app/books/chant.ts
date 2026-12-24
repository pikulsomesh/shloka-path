import type { Line } from '../../content/types'
import type { BookVerse } from '../../tools/books/format'
import { clipsOf, sung, type PlayerLine } from '../player/catalog'
import type { ClipList } from '../player/clips'
import { findTimes } from '../player/source'
import { clipVerse, namesOf } from './clips'
import type { PackedChapter } from './types'

/** The recorded chanting of the long books, fetched when a chapter of one is opened. */
const files = import.meta.glob<Record<string, ClipList>>('../../content/audio/clips.json', { import: 'default', query: '?books' })

const shown = new WeakMap<BookVerse, Line[]>()
/** The same objects for the page and the player, so that the line being chanted lights up, also when the reader comes back. */
export function linesOf(block: BookVerse): Line[] {
  let lines = shown.get(block)
  if (!lines) shown.set(block, (lines = block.lines.map((line, l) => ({ printed: line, easy: block.breaks?.[l]?.easy ?? line, words: [] }))))
  return lines
}

/** The recorded lines of a chapter, by the place of their verse among its blocks. */
export async function recordedIn(book: string, divisions: number, division: string, chapter: string, blocks: PackedChapter): Promise<Map<number, PlayerLine[]>> {
  const recorded = new Map<number, PlayerLine[]>()
  const list = (await Promise.all(Object.values(files).map((load) => load()))).find((books) => books[book])?.[book]
  if (!list) return recorded
  namesOf(blocks).forEach((name, i) => {
    const verse = name && clipVerse(book, divisions, division, chapter, name)
    if (verse && list[verse]) recorded.set(i, clipsOf({ [verse]: list[verse] }).map((clip) => sung(clip, findTimes)))
  })
  return recorded
}
