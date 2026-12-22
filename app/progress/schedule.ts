import { addDays } from './days'
import { isKnown, type Day, type Rating, type SavedEvent, type WordKey } from './format'

/** Days to wait before each review of a word or a verse. */
export const intervals = [1, 3, 7, 14, 30]

export interface ReviewState {
  /** Position in `intervals`. It equals their number once every review is done. */
  stage: number
  /** When the word comes back, or null once every review is done. */
  due: Day | null
}

export const stateAt = (stage: number, from: Day): ReviewState => {
  const wait = intervals[stage]
  return { stage, due: wait === undefined ? null : addDays(from, wait) }
}

/** Where a rated try leaves something that comes back for review. */
function afterTry(state: ReviewState, rating: Rating, day: Day): ReviewState {
  if (rating === 'missed') return stateAt(0, day)
  // An early try changes nothing, so the same one done offline on two devices counts once.
  if (state.due === null || day < state.due) return state
  return stateAt(state.stage + (rating === 'easy' ? 1 : 0), day)
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const inOrder = (events: readonly SavedEvent[]) => events.filter(isKnown).sort((a, b) => a.at - b.at || compare(a.id, b.id))

/** Replays the history to find where each difficult word stands. */
export function reviewStates(events: readonly SavedEvent[]): Map<WordKey, ReviewState> {
  const states = new Map<WordKey, ReviewState>()
  for (const event of inOrder(events)) {
    if (event.kind === 'step') {
      for (const word of event.words ?? []) states.set(word, stateAt(0, event.day))
    } else if (event.kind === 'review') {
      const state = states.get(event.word)
      if (state) states.set(event.word, afterTry(state, event.rating, event.day))
    }
  }
  return states
}

/** Replays the history to find where each verse stands that has been recited from memory. A first try that was missed does not count. */
export function verseStates(events: readonly SavedEvent[]): Map<string, ReviewState> {
  const states = new Map<string, ReviewState>()
  for (const event of inOrder(events)) {
    if (event.kind !== 'step' || event.step !== 'memory' || !event.rating) continue
    const state = states.get(event.verse)
    if (state) states.set(event.verse, afterTry(state, event.rating, event.day))
    else if (event.rating !== 'missed') states.set(event.verse, stateAt(0, event.day))
  }
  return states
}

/**
 * Replays the history to find where each join between two verses stands, by the verse that ends. Every try counts, also
 * a first one that was missed: that join is weak and comes back the next day. One that was easy at once waits longer.
 */
export function joinStates(events: readonly SavedEvent[]): Map<string, ReviewState> {
  const states = new Map<string, ReviewState>()
  for (const event of inOrder(events)) {
    if (event.kind !== 'join') continue
    states.set(event.after, afterTry(states.get(event.after) ?? { stage: 0, due: event.day }, event.rating, event.day))
  }
  return states
}

function dueFirst(states: ReadonlyMap<string, ReviewState>, today: Day): string[] {
  const due: { key: string; day: Day }[] = []
  for (const [key, state] of states) if (state.due !== null && state.due <= today) due.push({ key, day: state.due })
  return due.sort((a, b) => compare(a.day, b.day) || compare(a.key, b.key)).map(({ key }) => key)
}

/** Words to review today, longest overdue first. */
export const dueWords = (events: readonly SavedEvent[], today: Day): WordKey[] => dueFirst(reviewStates(events), today)

/** Verses to recite from memory again today, longest overdue first. */
export const dueVerses = (events: readonly SavedEvent[], today: Day): string[] => dueFirst(verseStates(events), today)

/** Joins to practise again today, longest overdue first. */
export const dueJoins = (events: readonly SavedEvent[], today: Day): string[] => dueFirst(joinStates(events), today)
