import { ekadashiDays } from './city-days.svelte'
import { locales, t } from '../lib/labels'

/** Why the Smarta and Vaishnava days differ. */
export type Reason = 'no-sunrise' | 'two-sunrises' | 'dashami-before-dawn' | 'long-dvadashi' | 'short-dvadashi'

/** From and to, as local time in the reader's city: YYYY-MM-DDTHH:MM. */
export type Window = [from: string, to: string]

export interface Ekadashi {
  name: string
  /** Days are written YYYY-MM-DD. The Smarta day is never the later one. */
  smarta: string
  vaishnava: string
  /** When to break the fast, on the day after it. */
  breakFast: { smarta: Window; vaishnava: Window }
  reason?: Reason
  /** ISKCON's day, when it is later than other Vaishnavas'. */
  iskcon?: string
  /** The choice of day rests on a few minutes. */
  close?: boolean
}

/** Every Ekadashi we have for the reader's city. Empty while they are being worked out. */
export const cityDates = (): Ekadashi[] => ekadashiDays.list

// labels
export const reasons: Record<Reason, string> = {
  'no-sunrise': 'The eleventh lunar day begins after one sunrise and ends before the next.',
  'two-sunrises': 'The eleventh lunar day covers two sunrises, and the twelfth is over before a third.',
  'dashami-before-dawn': 'The tenth lunar day runs into the last 96 minutes before sunrise.',
  'long-dvadashi': 'The twelfth lunar day covers two sunrises.',
  'short-dvadashi': 'The twelfth lunar day, when the fast is broken, ends before the next sunrise.',
}

export const iskconReason = 'The full or new moon day that follows covers two sunrises.'

/** The device's own date, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** One tradition's time to break a fast. */
export interface Ending {
  tradition: 'smarta' | 'vaishnava'
  window: Window
}

export const endingsOf = ({ breakFast }: Ekadashi): Ending[] =>
  (['smarta', 'vaishnava'] as const).map((tradition) => ({ tradition, window: breakFast[tradition] }))

/** The fasts that are broken on a day. */
export const breaksOn = (day: string, dates = cityDates()): Ending[] =>
  dates.flatMap(endingsOf).filter(({ window }) => window[0].startsWith(day))

/** Ekadashis that are not over yet, soonest first. */
export const upcoming = (day: string, dates = cityDates()): Ekadashi[] => dates.filter((date) => date.vaishnava >= day)

export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

/** "Saturday, January 2", or "Sat, Jan 2, 2027" for lists that run into the next year. */
export const writeDate = (day: string, style: 'long' | 'short' = 'long'): string =>
  new Date(day).toLocaleDateString(locales(), {
    timeZone: 'UTC',
    weekday: style,
    month: style,
    day: 'numeric',
    ...(style === 'short' && { year: 'numeric' }),
  })

/** "7:29 AM to 10:54 AM", with "Tue, Jan 19, " in front when asked. */
export function writeWindow([from, to]: Window, dated = false): string {
  const time = (at: string) =>
    new Date(`${at}Z`).toLocaleTimeString(locales(), { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).replace(/\s/, ' ')
  return t`${dated ? `${new Date(from.slice(0, 10)).toLocaleDateString(locales(), { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })}, ` : ''}${time(from)} to ${time(to)}`
}

/** True from the day before the first day to the end of the last. */
export const isSoon = (date: Ekadashi, day: string): boolean => daysBetween(day, date.smarta) <= 1

/** How far off an Ekadashi is, such as "in 12 days" or "today for Vaishnavas". */
export function whenIs(date: Ekadashi, day: string): string {
  const away = daysBetween(day, date.smarta)
  if (away < 0) return t('today for Vaishnavas')
  if (away === 0) return date.smarta === date.vaishnava ? t('today') : t('today for Smartas')
  return away === 1 ? t('tomorrow') : t`in ${away} days`
}

/** True on an Ekadashi and the day before, when the full reading is the main thing on Today. */
export function readingLeads(day = today()): boolean {
  const next = upcoming(day)[0]
  return next !== undefined && isSoon(next, day)
}
