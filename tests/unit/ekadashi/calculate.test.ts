import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DALLAS, ekadashis, localDate, lunarMonth, tithiAt } from '../../../tools/ekadashi/calculate'
import { datesFile } from '../../../tools/ekadashi/write'
import { dallasSmarta2026, dallasVaishnava2026, houstonVaishnava } from './published'

const HOUSTON = { latitude: 29.7667, longitude: -95.3667, timeZone: 'America/Chicago' }

const inYears = (days: string[], ...years: string[]) => days.filter((day) => years.includes(day.slice(0, 4)))

test('the saved dates are what the calculation gives', () => {
  expect(readFileSync('content/ekadashi/dallas.json', 'utf8')).toBe(datesFile())
})

test('Dallas dates agree with a published calendar', () => {
  const dates = [...ekadashis(2025, 2027, DALLAS)]
  expect(inYears(dates.map((date) => date.smarta), '2026')).toEqual(dallasSmarta2026)
  // The one known difference is explained in docs/ekadashi.md.
  const published = dallasVaishnava2026.map((day) => (day === '2026-02-28' ? '2026-02-27' : day))
  expect(inYears(dates.map((date) => date.vaishnava), '2026')).toEqual(published)
})

test('Vaishnava dates agree with the Houston temple for two years', () => {
  const days = [...ekadashis(2024, 2027, HOUSTON)].map((date) => date.vaishnava)
  expect(inYears(days, '2025', '2026')).toEqual(houstonVaishnava)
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
