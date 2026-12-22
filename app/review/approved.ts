import type { Meaning, Verse } from '../../content/types'
import { latest, readReviewFile, same, senseOf } from './model'

/** Whether Somesh has approved a meaning exactly as it reads now. */
export async function isApproved(id: string, meaning: Meaning, verse?: Verse): Promise<boolean> {
  const { default: record } = await import('../../content/review/decisions.json?raw')
  const answer = latest(readReviewFile(record)).get(id)
  return !!answer && answer.verdict !== 'redo' && same(answer.seen, senseOf(meaning, verse))
}
