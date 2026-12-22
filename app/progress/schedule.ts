import { addDays } from './days'
import { isKnown, type Day, type SavedEvent, type WordKey } from './format'

/** Days to wait before each review of a word. */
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

/** Replays the history to find where each difficult word stands. */
export function reviewStates(events: readonly SavedEvent[]): Map<WordKey, ReviewState> {
  const states = new Map<WordKey, ReviewState>()
  const ordered = events.filter(isKnown).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  for (const event of ordered) {
    if (event.kind === 'step') {
      for (const word of event.words ?? []) states.set(word, stateAt(0, event.day))
    } else if (event.kind === 'review') {
      const state = states.get(event.word)
      if (!state) continue
      if (event.rating === 'missed') {
        states.set(event.word, stateAt(0, event.day))
      } else if (state.due !== null && event.day >= state.due) {
        // An early review changes nothing, so the same one done offline on two devices counts once.
        states.set(event.word, stateAt(state.stage + (event.rating === 'easy' ? 1 : 0), event.day))
      }
    }
  }
  return states
}

/** Words to review today, longest overdue first. */
export function dueWords(events: readonly SavedEvent[], today: Day): WordKey[] {
  const due: { word: WordKey; day: Day }[] = []
  for (const [word, state] of reviewStates(events)) {
    if (state.due !== null && state.due <= today) due.push({ word, day: state.due })
  }
  const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
  return due.sort((a, b) => compare(a.day, b.day) || compare(a.word, b.word)).map(({ word }) => word)
}
