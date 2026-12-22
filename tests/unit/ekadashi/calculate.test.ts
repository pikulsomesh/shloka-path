import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DALLAS, ekadashis, localDate, lunarMonth, tithiAt } from '../../../app/almanac/calculate'
import { calendarToFollow, datesFile } from '../../../tools/ekadashi/write'
import { dallasBreakFast, dallasSmarta2026, dallasVaishnava2026, houstonBreakFast, houstonVaishnava } from './published'
import { cities, delhiBreakFast, melbourneBreakFast, published } from './published-cities'

const HOUSTON = { latitude: 29.7667, longitude: -95.3667, timeZone: 'America/Chicago' }

const inYears = (days: string[], ...years: string[]) => days.filter((day) => years.includes(day.slice(0, 4)))

test('the saved dates are what the calculation gives', () => {
  expect(readFileSync('content/ekadashi/dallas.json', 'utf8')).toBe(datesFile())
  expect(readFileSync('public/calendar/ekadashi-dallas.ics', 'utf8')).toBe(calendarToFollow())
})

test('Dallas dates agree with a published calendar', () => {
  const dates = [...ekadashis(2025, 2027, DALLAS)]
  expect(inYears(dates.map((date) => date.smarta), '2026')).toEqual(dallasSmarta2026)
  // The one known difference is explained in docs/ekadashi.md.
  const published = dallasVaishnava2026.map((day) => (day === '2026-02-28' ? '2026-02-27' : day))
  expect(inYears(dates.map((date) => date.vaishnava), '2026')).toEqual(published)
})

/** Where a published list differs from ours. docs/ekadashi.md says why we keep ours. */
const known = [
  // One website gives a Vaishnava day later. No other Vaishnava list we read does.
  ...['New Delhi', 'Chennai', 'London', 'New York', 'Singapore', 'Dubai'].map((city) => `${city} vaishnava 2026-02-28`),
  ...['New Delhi', 'Chennai', 'Sydney', 'Singapore', 'Dubai'].map((city) => `${city} vaishnava 2026-09-23`),
  // A few minutes decide it, and the app says so.
  'Sydney smarta 2027-07-29',
]

test('dates agree with published ones for ten other cities', { timeout: 60_000 }, () => {
  const differ = new Set<string>()
  let compared = 0
  for (const [city, place] of Object.entries(cities)) {
    const dates = [...ekadashis(2026, 2027, place)]
    for (const list of published.filter((one) => one.city === city)) {
      const ours = new Set(dates.map((date) => (list.tradition === 'smarta' ? date.smarta : (list.tradition === 'iskcon' && date.iskcon) || date.vaishnava)))
      for (const [year, days] of Object.entries(list.days)) {
        for (const day of days.split(' ')) {
          compared++
          if (!ours.has(`${year}-${day}`)) differ.add(`${city} ${list.tradition} ${year}-${day}`)
        }
      }
    }
  }
  expect(compared).toBeGreaterThan(700)
  expect([...differ].sort()).toEqual([...known].sort())
})

test('a date that rests on a few minutes says so', () => {
  expect([...ekadashis(2027, 2027, cities['Sydney']!)].find(({ smarta }) => smarta === '2027-07-30')?.close).toBe(true)
})

test('Vaishnava dates agree with the Houston temple for two years', () => {
  const days = [...ekadashis(2024, 2027, HOUSTON)].map((date) => date.vaishnava)
  expect(inYears(days, '2025', '2026')).toEqual(houstonVaishnava)
})

test('times to break the fast agree with published ones to within 2 minutes', () => {
  const minutes = (time: string) => Date.parse(`${time}Z`) / 60_000
  const compare = (ours: [string, string][], published: [string, string][]) => {
    for (const [from, to] of published) {
      const window = ours.find(([start]) => start.slice(0, 10) === from.slice(0, 10))
      expect(window, from).toBeDefined()
      expect(Math.abs(minutes(window![0]) - minutes(from)), from).toBeLessThanOrEqual(2)
      expect(Math.abs(minutes(window![1]) - minutes(to)), to).toBeLessThanOrEqual(2)
    }
  }
  compare([...ekadashis(2025, 2026, HOUSTON)].map((date) => date.breakFast.vaishnava), houstonBreakFast)
  compare([...ekadashis(2026, 2028, cities['New Delhi']!)].map((date) => date.breakFast.smarta), delhiBreakFast)
  compare([...ekadashis(2026, 2027, DALLAS)].map((date) => date.breakFast.smarta), dallasBreakFast)
})

test('every fast is broken on the next day, within a usable time', () => {
  for (const date of ekadashis(2026, 2040, DALLAS)) {
    for (const day of ['smarta', 'vaishnava'] as const) {
      const [from, to] = date.breakFast[day]
      expect(Date.parse(from.slice(0, 10)) - Date.parse(date[day]), from).toBe(86_400_000)
      expect(to.slice(0, 10)).toBe(from.slice(0, 10))
      const minutes = (Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60_000
      // Only a Dvadashi that ends just after sunrise leaves less time. Both ends are rounded inwards.
      expect(minutes, from).toBeGreaterThanOrEqual(from.slice(11) < '08:00' ? 1 : 8)
    }
  }
})

test('names follow the lunar month, with the extra month of 2026', () => {
  const names = new Map([...ekadashis(2026, 2026, DALLAS)].map((date) => [date.smarta, date.name]))
  expect(['2026-05-12', '2026-05-26', '2026-06-11', '2026-06-25', '2026-12-19'].map((day) => names.get(day))).toEqual(
    ['Aparā', 'Padminī', 'Paramā', 'Nirjalā', 'Mokṣadā'],
  )
  expect(lunarMonth(Date.UTC(2026, 5, 1))).toEqual({ index: 2, extra: true })
  expect(lunarMonth(Date.UTC(2026, 6, 1))).toEqual({ index: 2, extra: false })
})

test('no Ekadashi is missed and the Smarta day is never later', () => {
  const dates = [...ekadashis(2026, 2040, DALLAS)]
  dates.forEach((date, i) => {
    const gap = (day: string) => (Date.parse(date[day as 'smarta']) - Date.parse(dates[i - 1]![day as 'smarta'])) / 86_400_000
    if (i > 0) for (const day of ['smarta', 'vaishnava']) expect(gap(day), date.smarta).toBeGreaterThanOrEqual(13)
    if (i > 0) for (const day of ['smarta', 'vaishnava']) expect(gap(day), date.smarta).toBeLessThanOrEqual(17)
    const apart = (Date.parse(date.vaishnava) - Date.parse(date.smarta)) / 86_400_000
    expect(apart, date.smarta).toBe(date.reason ? 1 : 0)
  })
})

test('lunar days and local dates', () => {
  // Full moon on 2026-01-03 at 10:03 UTC.
  expect(tithiAt(Date.UTC(2026, 0, 3, 9))).toBe(15)
  expect(tithiAt(Date.UTC(2026, 0, 3, 11))).toBe(1)
  expect(localDate(Date.UTC(2026, 0, 3, 5), DALLAS)).toBe('2026-01-02')
})
