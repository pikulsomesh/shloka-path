import { cityDates, daysBetween, type Ekadashi } from '../ekadashi/calendar'
import type { Keeps } from '../ekadashi/saved'

/** The parts of the guide, in the order a reader meets them. */
export type Part = 'before' | 'morning' | 'day' | 'night' | 'after'

/** The day or days of the fast, soonest first. */
export function fastDays(date: Ekadashi, keeps: Keeps): string[] {
  if (keeps !== 'both') return [date[keeps]]
  return date.smarta === date.vaishnava ? [date.smarta] : [date.smarta, date.vaishnava]
}

/** The Ekadashi to guide someone through. It stays until the end of the day after, when the fast is broken. */
export const fastToGuide = (day: string, keeps: Keeps, dates = cityDates()): Ekadashi | undefined =>
  dates.find((date) => daysBetween(fastDays(date, keeps).at(-1)!, day) <= 1)

/** The part of the guide that matters at this moment. */
export function partNow(date: Ekadashi, keeps: Keeps, day: string, hour: number): Part {
  const days = fastDays(date, keeps)
  if (days.includes(day)) return hour < 11 ? 'morning' : hour < 18 ? 'day' : 'night'
  return daysBetween(days[0]!, day) > 0 ? 'after' : 'before'
}

/** The day before or after, as YYYY-MM-DD. */
export const shiftDay = (day: string, by: number): string => new Date(Date.parse(day) + by * 86_400_000).toISOString().slice(0, 10)
