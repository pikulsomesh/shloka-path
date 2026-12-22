import type { CalendarEvent } from '../almanac/ics'
import { about } from './about'
import type { Festival } from './festivals'

const DAY = 86_400_000
const traditions = { all: '', smarta: 'Smarta', vaishnava: 'Vaishnava' }

/** Vaikuntha Ekadashi can come in January and again in December, so the first weeks of January count as the year before. */
const yearOf = (day: string) => new Date(Date.parse(day) - 17 * DAY).getUTCFullYear()

/** An all-day entry for each day that a tradition keeps, or may keep. */
export const festivalEvents = (festivals: Festival[], city: string): CalendarEvent[] =>
  festivals.flatMap(({ id, days }) =>
    days.flatMap(({ by, on }) =>
      on.map((date, i) => {
        const note = [traditions[by], on.length > 1 && 'possible day'].filter(Boolean).join(', ')
        return {
          id: `festival-${id}-${yearOf(date)}-${by}${i > 0 ? `-${i + 1}` : ''}`,
          date,
          title: about[id].title + (note && ` (${note})`),
          description: `${about[id].marks}\nCalculated for ${city}. If your temple gives another day, follow your temple.`,
        }
      }),
    ),
  )
