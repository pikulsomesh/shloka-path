import type { Kind } from '../../content/types'
import { texts, type Text } from './text'

/** The texts in groups, for choosing one from a <select>. The Library has finer kinds, in app/library/filing.ts. */
// labels
const kinds: Record<Kind, string> = {
  names: 'Lists of names',
  scripture: 'Gītā and Purāṇas',
  venkatesha: 'Veṅkaṭeśa, for the morning',
  hymns: 'Hymns',
  prayers: 'Daily prayers',
}

/** Titles are English labels, so look them up where they are shown. */
export const shelves: { kind: Kind; title: string; texts: Text[] }[] = Object.entries(kinds).map(([kind, title]) => ({
  kind: kind as Kind,
  title,
  texts: texts.filter((text) => text.kind === kind),
}))
