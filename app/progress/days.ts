import type { Day } from './format'

const pad = (value: number) => String(value).padStart(2, '0')

/** The calendar day where the learner is now. */
export function dayOf(time: Date | number): Day {
  const date = new Date(time)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Counts in UTC, where every day has 24 hours, so clock changes cannot shift the result. */
export function addDays(day: Day, count: number): Day {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}
