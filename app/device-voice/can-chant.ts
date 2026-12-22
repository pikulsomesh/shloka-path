import filed from '../../content/library.json'
import type { TextLanguage } from '../../content/types'

/** Vedic texts are sung with tones, which the voice does not know. Chanting without them would teach a mistake. */
const VEDIC = ['suktams', 'upanishads']
/** The same by name, for a book that the Library files elsewhere or has not filed yet. */
const VEDIC_NAME = /(-suktam|-rudram|-upanishad|-atharvashirsha|\/shanti-mantras|\/mantra-pushpam)$/

/** Whether the voice may chant a book. The id is the one that the Library uses, such as "book/mahabharata". */
export function canChant(id: string, language: TextLanguage | undefined): boolean {
  const entry = (filed as Record<string, { kind?: string }>)[id]
  return language === 'sa' && !VEDIC.includes(entry?.kind ?? '') && !VEDIC_NAME.test(id)
}
