import { addDays } from './days'
import { isPractice, type Day, type SavedEvent } from './format'

/** Rest days allowed in any seven days in a row. */
export const REST_DAYS = 2

export interface Streak {
  /** Days with practice. Rest days keep the streak going but are not counted. */
  days: number
  practisedToday: boolean
  /** How many of the coming days could be missed in a row without ending the streak. */
  restDaysLeft: number
}

/** Counts practice days back from a day, until a gap is too long. That day itself may still be open. */
function countBack(practised: ReadonlySet<Day>, today: Day): number {
  // Travelling west can leave practice dated tomorrow.
  let days = practised.has(addDays(today, 1)) ? 1 : 0
  if (practised.has(today)) days += 1
  const rests: Day[] = []
  for (let day = addDays(today, -1); ; day = addDays(day, -1)) {
    if (practised.has(day)) {
      days += 1
      continue
    }
    rests.push(day)
    const weekEnd = addDays(day, 6)
    if (rests.filter((rest) => rest <= weekEnd).length > REST_DAYS) return days
  }
}

export function streak(events: readonly SavedEvent[], today: Day): Streak {
  const tomorrow = addDays(today, 1)
  const practised = new Set(events.filter((event) => isPractice(event) && event.day <= tomorrow).map((event) => event.day))
  const days = countBack(practised, today)
  const practisedToday = practised.has(today)

  let restDaysLeft = 0
  if (days > 0) {
    const firstOpen = practisedToday ? tomorrow : today
    while (restDaysLeft < REST_DAYS && countBack(practised, addDays(firstOpen, restDaysLeft + 1)) === days) restDaysLeft += 1
  }
  return { days, practisedToday, restDaysLeft }
}
