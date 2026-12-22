import { instantAt } from '../almanac/clock.ts'
import type { CalendarEvent } from '../almanac/ics.ts'
import type { Ekadashi } from './calendar.ts'
import type { Keeps } from './saved.ts'

const DAY = 86_400_000
const names = { smarta: 'Smarta', vaishnava: 'Vaishnava' }

const dayBefore = (day: string) => new Date(Date.parse(day) - DAY).toISOString().slice(0, 10)

/**
 * Which Ekadashi this is, counting on from the first of 2026. They come every 14.77 days on average, so the number is the
 * same in every city even where the day is not.
 */
export const numberOf = ({ smarta }: Ekadashi): number => Math.round((Date.parse(smarta) - Date.parse('2026-01-13')) / DAY / 14.765294)

/** The evening before, the fasting day and the time to break the fast, for each Ekadashi and each tradition asked for. */
export function ekadashiEvents(dates: Ekadashi[], keeps: Keeps, city: { name: string; timeZone: string }): CalendarEvent[] {
  const traditions = keeps === 'both' ? (['smarta', 'vaishnava'] as const) : [keeps]
  return dates.flatMap((date) => {
    const id = `ekadashi-${numberOf(date)}`
    const title = `${date.name} Ekadashi`
    // One entry when both traditions keep the same day.
    const together = keeps === 'both' && date.smarta === date.vaishnava
    const fasts = (together ? (['smarta'] as const) : traditions).flatMap((tradition): CalendarEvent[] => {
      const day = date[tradition]
      const whose = keeps === 'both' && !together ? ` (${names[tradition]})` : ''
      const eve = dayBefore(day)
      return [
        {
          id: `${id}-${tradition}-eve`,
          date: eve,
          title: `Tomorrow is ${title}${whose}`,
          from: instantAt(`${eve}T18:00`, city.timeZone),
          to: instantAt(`${eve}T18:15`, city.timeZone),
        },
        {
          id: `${id}-${tradition}`,
          date: day,
          title: `${title}${whose}`,
          description: `Calculated for ${city.name}. If your temple gives another day, follow your temple.`,
        },
      ]
    })
    const endings = traditions.map((tradition): CalendarEvent => {
      const [from, to] = date.breakFast[tradition]
      return {
        id: `${id}-${tradition}-break`,
        date: from.slice(0, 10),
        title: `Break the ${title} fast${keeps === 'both' ? ` (${names[tradition]})` : ''}`,
        description: `Calculated for ${city.name}. If your temple gives another time, follow your temple.`,
        from: instantAt(from, city.timeZone),
        to: instantAt(to, city.timeZone),
      }
    })
    return [...fasts, ...endings]
  })
}
