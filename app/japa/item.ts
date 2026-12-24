import type { Line, Verse } from '../../content/types'
import { findVerse, nameOf } from '../lib/text'
import { sourceOf, verseSource, type Source } from '../meanings/sources'
import type { Hit } from '../reader/search'

/** Something to repeat: one name, or one printed line. */
export interface Item {
  /** "<verse id>/<name number>", or counting from 1, "<verse id>/line-<n>" or "<verse id>/word-<n>". It is also the address after #/japa/. */
  key: string
  verse: Verse
  roman: string
  /** For a name. */
  name?: number
  meaning?: string
  /** Where its translation is found. */
  source?: Source
  /** For a line, so that it can be drawn with its breaks and marks. */
  line?: Line
}

/** Nothing, if the texts no longer have it. */
export function findItem(key: string): Item | undefined {
  const [, id = '', part = ''] = /^([^/]+)\/([^/]+)$/.exec(key) ?? []
  const verse = findVerse(id)?.verse
  if (!verse) return undefined
  const lineNumber = /^line-([1-9]\d*)$/.exec(part)?.[1]
  if (lineNumber) {
    const line = verse.lines[Number(lineNumber) - 1]
    return line && { key, verse, roman: line.printed, line, meaning: verse.lines.length === 1 ? verse.meaning : undefined, source: verseSource(verse) }
  }
  const words = verse.lines.flatMap(({ words }) => words)
  const wordNumber = /^word-([1-9]\d*)$/.exec(part)?.[1]
  const word = wordNumber ? words[Number(wordNumber) - 1] : words.find(({ name }) => name !== undefined && String(name) === part)
  return word && { key, verse, roman: word.form, name: word.name, meaning: nameOf(word)?.meaning ?? word.meaning, source: sourceOf(word) }
}

/** The item for a search result. */
export function keyOf(hit: Hit): string {
  if (hit.kind === 'name') return `${hit.verse}/${hit.name}`
  const lines = findVerse(hit.verse)?.verse.lines ?? []
  return `${hit.verse}/line-${lines.findIndex(({ printed }) => printed === hit.line) + 1}`
}

/** Lines of the texts that are often repeated by themselves. The first is offered to a new learner. */
export const suggestions = ['vsn-dhyana-2-refrain/line-1', 'vsn-prayers-6-refrain/line-1', 'vsn-closing-5/line-1']
