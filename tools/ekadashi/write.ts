// Writes the dates that the app reads:
//   node tools/ekadashi/write.ts
import { writeFileSync } from 'node:fs'
import { DALLAS, ekadashis } from './calculate.ts'

export const YEARS = [2026, 2040] as const

/** One Ekadashi to a line, so that a change to a date is easy to see. */
export const datesFile = (): string => `[\n${[...ekadashis(...YEARS, DALLAS)].map((day) => `  ${JSON.stringify(day)}`).join(',\n')}\n]\n`

if (import.meta.main) writeFileSync(new URL('../../content/ekadashi/dallas.json', import.meta.url), datesFile())
