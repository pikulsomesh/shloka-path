import type { Verse } from '../../content/types'
import { isFetched } from '../lib/chapters'
import { findVerse, texts, type Text } from '../lib/text'
import type { SavedEvent } from '../progress/format'
import type { ReviewState } from '../progress/schedule'
import { path, type TitledLevel } from '../progress/verses'

/** The place where one verse ends and the next begins. It is saved under the id of the verse that ends. */
export interface Join {
  from: Verse
  to: Verse
  /** The first line of the verse that ends which is shown. It is the last line, or an earlier one where the last is a refrain. */
  start: number
}

/** Texts whose sections are not recited one after another. */
const SECTIONS_APART = new Set(['gita', 'prayers', 'jyotirlinga'])

/** Verses whose first half is missing from the open copy, so how they begin cannot be shown. */
export const BEGINNING_MISSING = ['lsn-closing-76', 'lsn-closing-77']

/**
 * Verses in chapters that are fetched later, which end in the same line as another verse of their text. Their lines are
 * not here to be compared when the app starts.
 */
export const SAME_ENDING = ['gita-2-58', 'gita-2-68', 'gita-3-23', 'gita-4-11']

function areJoined(text: Text, from: Verse, to: Verse): boolean {
  if (from.metre === 'prose' || to.metre === 'prose' || BEGINNING_MISSING.includes(to.id)) return false
  if (from.section !== to.section) return !SECTIONS_APART.has(text.id)
  // A jump in the numbers is a verse that the open copy lacks.
  return !from.number || !to.number || to.number === from.number + 1
}

/** Where to begin, so that what is shown ends one verse of the text only. A verse with nothing of its own is shown whole. */
function startOf(text: Text, from: Verse): number {
  if (isFetched(from.id)) return from.lines.length - (SAME_ENDING.includes(from.id) ? 2 : 1)
  const tail = (verse: Verse, count: number) => verse.lines.slice(-count).map(({ printed }) => printed).join(' ')
  let count = 1
  while (count < from.lines.length && text.verses.some((verse) => verse !== from && tail(verse, count) === tail(from, count))) count++
  return from.lines.length - count
}

const joins = new Map<string, Join>()
for (const text of texts) {
  for (const [index, to] of text.verses.entries()) {
    const from = text.verses[index - 1]
    if (from && areJoined(text, from, to)) joins.set(from.id, { from, to, start: startOf(text, from) })
  }
}

export const joinAfter = (id: string | undefined): Join | undefined => (id ? joins.get(id) : undefined)

export interface JoinLevel {
  level: TitledLevel
  joins: Join[]
}

/** The joins of a text, in the levels that its verses are learned in. */
export const joinLevels = (textId: string): JoinLevel[] =>
  path
    .filter((level) => findVerse(level.verses[0]!.id)?.text.id === textId)
    .map((level) => ({ level, joins: level.verses.flatMap((verse) => joinAfter(verse.id) ?? []) }))
    .filter(({ joins }) => joins.length > 0)

/** The text that was last practised from memory, or the first one. */
export function textInUse(events: readonly SavedEvent[]): string {
  const last = events.findLast((event) => event.kind === 'join' || (event.kind === 'step' && event.step === 'memory'))
  const verse = last && ('after' in last ? last.after : 'verse' in last ? last.verse : undefined)
  return (typeof verse === 'string' && findVerse(verse)?.text.id) || texts[0]!.id
}

type Tried = ReadonlyMap<string, ReviewState>

/**
 * The next join of a text that has not been tried. It is the first one onwards from the given verse. Without one, it is
 * the first between two verses that the learner knows by heart, or else the first of all.
 */
export function nextJoin(textId: string, tried: Tried, isKnown: (verse: Verse) => boolean, from?: Verse): Join | undefined {
  const all = joinLevels(textId).flatMap(({ joins }) => joins)
  const start = from ? all.findIndex((join) => join.from === from) + 1 : 0
  const left = [...all.slice(start), ...all.slice(0, start)].filter((join) => join.from !== from && !tried.has(join.from.id))
  return (!from && left.find((join) => isKnown(join.from) && isKnown(join.to))) || left[0]
}
