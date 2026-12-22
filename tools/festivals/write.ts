// Writes the festival days that the app reads:
//   node tools/festivals/write.ts
import { writeFileSync } from 'node:fs'
import { DALLAS } from '../../app/almanac/calculate.ts'
import { YEARS } from '../ekadashi/write.ts'
import { festivals } from './calculate.ts'

/** One festival to a line, so that a change to a date is easy to see. */
export const festivalsFile = (): string => `[\n${festivals(...YEARS, DALLAS).map((day) => `  ${JSON.stringify(day)}`).join(',\n')}\n]\n`

if (import.meta.main) writeFileSync(new URL('../../content/festivals/dallas.json', import.meta.url), festivalsFile())
