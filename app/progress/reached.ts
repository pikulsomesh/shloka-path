/** What the page "How far you have come" shows. Everything is worked out from the saved history. */
import { addDays } from './days'
import { isPractice, type Day, type SavedEvent, type VowEvent } from './format'
import type { StepsDone } from './path'
import { reviewStates, verseStates } from './schedule'

/** How much of some verses is known. A verse is known once it has been said from memory, in a lesson or by itself. */
export function known(done: StepsDone, verses: readonly { id: string }[]): { byHeart: number; begun: number } {
  const steps = verses.flatMap(({ id }) => done.get(id) ?? [])
  const byHeart = steps.filter((each) => each.has('memory')).length
  return { byHeart, begun: steps.length - byHeart }
}

/** Every day with practice, first one first. A day dated tomorrow can come from travelling west. */
export const practiceDays = (events: readonly SavedEvent[], today: Day): Day[] =>
  [...new Set(events.filter((event) => isPractice(event) && event.day <= addDays(today, 1)).map(({ day }) => day))].sort()

/** Whole weeks from Sunday to Saturday. The last one has today in it. */
export function weeksUntil(today: Day, count: number): Day[][] {
  const sunday = addDays(today, -new Date(`${today}T00:00:00Z`).getUTCDay())
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(sunday, (week - count + 1) * 7 + day)))
}

export interface Readings {
  /** Read from start to finish at one time. */
  whole: number
  /** Read once through as a vow of daily parts. */
  inParts: number
}

export function readingsOf(events: readonly SavedEvent[], text: { id: string; verses: readonly { id: string }[] }): Readings {
  const last = text.verses.at(-1)?.id
  const vows = new Set(events.filter((event) => event.kind === 'vow' && (event as VowEvent).text === text.id).map(({ id }) => id))
  const finished = events.filter((event) => event.kind === 'part' && 'to' in event && event.to === last && vows.has(event.vow as string))
  return {
    whole: events.filter((event) => event.kind === 'reading' && event.text === text.id).length,
    inParts: new Set(finished.map((event) => 'vow' in event && event.vow)).size,
  }
}

/** Finished rounds of each thing repeated, most rounds first. */
export function roundsByItem(events: readonly SavedEvent[]): { item: string; rounds: number }[] {
  const rounds = new Map<string, number>()
  for (const event of events) {
    if (event.kind === 'japa' && 'item' in event && typeof event.item === 'string') rounds.set(event.item, (rounds.get(event.item) ?? 0) + 1)
  }
  return [...rounds].map(([item, count]) => ({ item, rounds: count })).sort((a, b) => b.rounds - a.rounds)
}

export interface ComingBack {
  day: Day
  words: number
  verses: number
}

/** How many words and verses come back on each day, soonest first. What is overdue comes back today. */
export function comingBack(events: readonly SavedEvent[], today: Day, has: { word: (key: string) => unknown; verse: (id: string) => unknown }): ComingBack[] {
  const days = new Map<Day, ComingBack>()
  const add = (due: Day | null, what: 'words' | 'verses') => {
    if (due === null) return
    const day = due < today ? today : due
    const entry = days.get(day) ?? { day, words: 0, verses: 0 }
    entry[what] += 1
    days.set(day, entry)
  }
  for (const [key, { due }] of reviewStates(events)) if (has.word(key)) add(due, 'words')
  for (const [id, { due }] of verseStates(events)) if (has.verse(id)) add(due, 'verses')
  return [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1))
}
