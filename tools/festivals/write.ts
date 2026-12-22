// Writes the festival days that the app reads:
//   node tools/festivals/write.ts
import { writeFileSync } from 'node:fs'
import { DALLAS } from '../../app/almanac/calculate.ts'
import { YEARS } from '../ekadashi/write.ts'
import type { Festival } from '../../app/festivals/festivals.ts'
import { festivals } from '../../app/festivals/calculate.ts'

const firstDay = ({ days }: Festival) => days.map(({ on }) => on[0]!).sort()[0]!
const inOrder = [...festivals(...YEARS, DALLAS)].sort((a, b) => firstDay(a).localeCompare(firstDay(b)))

/** One festival to a line, so that a change to a date is easy to see. */
export const festivalsFile = (): string => `[\n${inOrder.map((day) => `  ${JSON.stringify(day)}`).join(',\n')}\n]\n`

if (import.meta.main) writeFileSync(new URL('../../content/festivals/dallas.json', import.meta.url), festivalsFile())
