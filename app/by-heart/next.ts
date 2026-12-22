import type { Verse } from '../../content/types'
import type { StepsDone } from '../progress/path'
import { lessonFor, path } from '../progress/verses'

const verses = path.flatMap((level) => level.verses)

export const isKnown = (done: StepsDone, verse: Verse): boolean => done.get(verse.id)?.has('memory') ?? false

/** The verse to learn next: the first one not known yet, looking onwards from this one and then from the start. */
export function nextToLearn(done: StepsDone, from?: Verse): Verse | undefined {
  const start = from ? verses.indexOf(from) + 1 : 0
  return [...verses.slice(start), ...verses.slice(0, start)].find((verse) => verse !== from && !isKnown(done, verse))
}

/** The verses to say again today, longest overdue first. Any that the text no longer has are left out. */
export const toSayAgain = (due: readonly string[]): Verse[] => due.flatMap((id) => lessonFor(id) ?? [])
