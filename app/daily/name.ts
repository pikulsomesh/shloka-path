import { names } from '../lib/text'
import type { Day } from '../progress/format'

/** The day of name 1. The names then follow in the order of the text, and begin again after 1,000 days. */
const FIRST_DAY = '2026-12-21'

const dayNumber = (day: Day) => Date.parse(`${day}T00:00:00Z`) / 86_400_000

/** The name for a day, the same on every device. The key is its address in Read. */
export function nameOfDay(day: Day) {
  const since = dayNumber(day) - dayNumber(FIRST_DAY)
  const name = names[((since % names.length) + names.length) % names.length]!
  return { name, key: `vsn-names-${name.verse}/${name.n}` }
}
