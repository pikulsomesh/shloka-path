import type { Day, LettersEvent, SavedEvent } from '../progress/format'
import { stateAt, type ReviewState } from '../progress/schedule'
import type { Letter } from './lessons'
import type { Course } from './scripts'

const isRound = (event: SavedEvent): event is LettersEvent => event.kind === 'letters'
const roundsIn = (events: readonly SavedEvent[], course: Course) =>
  events.filter(isRound).filter(({ script }) => script === course)

export const lessonsDone = (events: readonly SavedEvent[], course: Course): Set<string> =>
  new Set(roundsIn(events, course).flatMap(({ lesson }) => lesson ?? []))

/** The script of the latest round, on any device. */
export const lastScript = (events: readonly SavedEvent[]): string | undefined => events.findLast(isRound)?.script

/** Where each letter stands. Letters come back after the same number of days as difficult words do. */
function states(events: readonly SavedEvent[], course: Course): Map<Letter, ReviewState> {
  const found = new Map<Letter, ReviewState>()
  for (const { day, right, missed } of roundsIn(events, course)) {
    for (const letter of missed) found.set(letter, stateAt(0, day))
    for (const letter of right) {
      const state = found.get(letter)
      if (!state) found.set(letter, stateAt(0, day))
      // An early answer changes nothing, so the same round done offline on two devices counts once.
      else if (state.due !== null && day >= state.due) found.set(letter, stateAt(state.stage + 1, day))
    }
  }
  return found
}

/** Letters to look at again today, longest overdue first. */
export const dueLetters = (events: readonly SavedEvent[], course: Course, today: Day): Letter[] =>
  [...states(events, course)]
    .flatMap(([letter, { due }]) => (due !== null && due <= today ? [{ letter, due }] : []))
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0))
    .map(({ letter }) => letter)
