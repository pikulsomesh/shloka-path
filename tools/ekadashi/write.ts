// Writes the dates that the app reads, and the calendar that people can follow:
//   node tools/ekadashi/write.ts
import { writeFileSync } from 'node:fs'
import { DALLAS, ekadashis } from '../../app/almanac/calculate.ts'
import { calendarFile } from '../../app/almanac/ics.ts'
import { ekadashiEvents } from '../../app/ekadashi/events.ts'

export const YEARS = [2026, 2040] as const

const dates = [...ekadashis(...YEARS, DALLAS)]

/** One Ekadashi to a line, so that a change to a date is easy to see. */
export const datesFile = (): string => `[\n${dates.map((day) => `  ${JSON.stringify(day)}`).join(',\n')}\n]\n`

/** Calendar apps read the whole file each time, so it holds only the next few years. */
const TO_FOLLOW = ['2026-12-22', '2032'] as const
const followed = dates.filter(({ smarta }) => smarta >= TO_FOLLOW[0] && smarta < TO_FOLLOW[1])

/** Give a later time here when the dates change, so that calendars notice. */
const MADE = Date.UTC(2026, 11, 22)

export const calendarToFollow = (): string =>
  calendarFile(ekadashiEvents(followed, 'both', { name: 'Dallas', timeZone: DALLAS.timeZone }), 'Ekadashi in Dallas', MADE)

if (import.meta.main) {
  writeFileSync(new URL('../../content/ekadashi/dallas.json', import.meta.url), datesFile())
  writeFileSync(new URL('../../public/calendar/ekadashi-dallas.ics', import.meta.url), calendarToFollow())
}
