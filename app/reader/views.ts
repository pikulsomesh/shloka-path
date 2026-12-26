import type { Line } from '../../content/types'
import type { Settings } from '../lib/settings.svelte'

/** How one line of Sanskrit is written. */
export type OneView = 'easy' | 'printed'
/** "both" shows the whole verse as printed, and then again in short pieces. */
export type VerseChoice = OneView | 'both'

export const verseChoices: { value: VerseChoice; label: string }[] = [
  { value: 'easy', label: 'Easy to say' },
  { value: 'printed', label: 'As printed' },
  { value: 'both', label: 'Both' },
]
/** For the pages that can also show the words by themselves. */
export const allChoices: { value: Settings['view']; label: string }[] = [...verseChoices, { value: 'meaning', label: 'By meaning' }]

/** The reader's choice, for a page that does not show the words by themselves in the verse. */
export const verseChoice = (view: Settings['view']): VerseChoice => (view === 'meaning' ? 'easy' : view)

/** For a line that is shown once whatever the choice is, such as the name of the speaker. */
export const oneView = (view: Settings['view']): OneView => (view === 'printed' ? 'printed' : 'easy')

/** The ways to write a verse, one below the other. A verse with nothing to split is not shown twice. */
export function viewsOf(view: VerseChoice, lines: readonly Pick<Line, 'printed' | 'easy'>[]): OneView[] {
  if (view !== 'both') return [view]
  return lines.some(({ printed, easy }) => printed !== easy) ? ['printed', 'easy'] : ['printed']
}
