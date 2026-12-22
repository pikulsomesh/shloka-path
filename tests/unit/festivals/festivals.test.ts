import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { about, readings } from '../../../app/festivals/about'
import { festivalsNear, upcomingFestivals, whenFestival, writeObserved, type Festival, type FestivalId } from '../../../app/festivals/festivals'
import { findVerse } from '../../../app/lib/text'
import { DALLAS, ekadashis } from '../../../app/almanac/calculate'
import { festivals } from '../../../app/festivals/calculate'
import { festivalsFile } from '../../../tools/festivals/write'
import saved from '../../../content/festivals/dallas.json'
import { festivalEvents } from '../../../app/festivals/events'
import { byStar, cities2026, dallasSmarta, houstonVaishnava, vaikuntha } from './published'

const allFestivals = saved as Festival[]
const HOUSTON = { latitude: 29.7667, longitude: -95.3667, timeZone: 'America/Chicago' }

/** The days of one festival in one year for a tradition. */
const daysOf = (list: Festival[], id: FestivalId, year: string, by: 'smarta' | 'vaishnava') =>
  list.filter((festival) => festival.id === id).flatMap(({ days }) => days)
    .filter((day) => (day.by === by || day.by === 'all') && day.on[0]!.startsWith(year)).flatMap(({ on }) => on)

test('the saved days are what the calculation gives', () => {
  expect(readFileSync('content/festivals/dallas.json', 'utf8')).toBe(festivalsFile())
})

test('Vaishnava days agree with the Houston temple for three years', () => {
  const list = [...festivals(2025, 2027, HOUSTON)]
  for (const [id, day] of houstonVaishnava) expect(daysOf(list, id, day.slice(0, 4), 'vaishnava'), id).toEqual([day])
})

test('Smarta days agree with Dallas calendars', () => {
  for (const [id, day] of dallasSmarta) {
    // Our rule leaves this one open between two days. The calendar gives the first.
    const expected = day === '2026-09-22' ? [day, '2026-09-23'] : [day]
    expect(daysOf(allFestivals, id, day.slice(0, 4), 'smarta'), id).toEqual(expected)
  }
})

test('Vaikuntha Ekadashi follows the month of the sun', () => {
  const days = (year: string) => daysOf(allFestivals, 'vaikuntha-ekadashi', year, 'vaishnava')
  for (const day of vaikuntha) expect(days(day.slice(0, 4))).toContain(day)
  expect(days('2027')).toEqual([])
})

test('festivals on an Ekadashi use its fasting days', () => {
  const fasts = new Map([...ekadashis(2026, 2040, DALLAS)].map((day) => [day.smarta, day.vaishnava]))
  for (const { id, days } of allFestivals.filter((festival) => ['gita-jayanti', 'bhishma-ekadashi', 'vaikuntha-ekadashi'].includes(festival.id))) {
    expect(fasts.get(days[0]!.on[0]!), id).toBe(days.at(-1)!.on[0])
  }
})

test('every yearly festival comes once a year, and a doubt is never wider than two neighbouring days', () => {
  const ids = Object.keys(about) as FestivalId[]
  // In these years the star comes on the day the sun leaves the month, and the year is left out on purpose.
  const leftOut: Partial<Record<FestivalId, number>> = { nammalvar: 2038, 'ramanuja-jayanti': 2040 }
  const every = Array.from({ length: 15 }, (_, i) => 2026 + i)
  for (const id of ids.filter((id) => id !== 'vaikuntha-ekadashi')) {
    const years = allFestivals.filter((festival) => festival.id === id).map(({ days }) => Number(days[0]!.on[0]!.slice(0, 4)))
    expect(years, id).toEqual(every.filter((year) => year !== leftOut[id]))
  }
  for (const { id, days } of allFestivals) {
    const all = days.flatMap(({ on }) => on).map(Date.parse)
    expect(Math.max(...all) - Math.min(...all), id).toBeLessThanOrEqual(86_400_000)
  }
})

test('every festival has something to read, and the names are where the links say', () => {
  for (const id of Object.keys(about) as FestivalId[]) expect(readings(id).length, id).toBeGreaterThan(0)
  for (const { href, label } of Object.values(about).flatMap(({ read }) => read)) {
    const [, , verseId, name] = href.split('/')
    if (!name) continue
    const words = findVerse(verseId!)!.verse.lines.flatMap((line) => line.words)
    const form = words.find((word) => word.name === Number(name))?.form
    expect(form && label.toLowerCase().includes(form.slice(0, 3)), label).toBeTruthy()
  }
})

const split: Festival = { id: 'janmashtami', days: [{ by: 'smarta', on: ['2026-09-03'] }, { by: 'vaishnava', on: ['2026-09-04'] }] }
const open: Festival = { id: 'bhishma-ashtami', days: [{ by: 'smarta', on: ['2031-01-29', '2031-01-30'] }] }

test('says when a festival is', () => {
  expect(whenFestival(split, '2026-08-24')).toBe('is in 10 days')
  expect(whenFestival(split, '2026-09-02')).toBe('is tomorrow')
  expect(whenFestival(split, '2026-09-03')).toBe('is today for Smartas')
  expect(whenFestival(split, '2026-09-04')).toBe('is today for Vaishnavas')
  expect(whenFestival(open, '2031-01-28')).toBe('may be tomorrow')
  expect(whenFestival(open, '2031-01-30')).toBe('may be today')
  expect(writeObserved(open.days[0]!, 'short')).toBe('Smarta: Wed, Jan 29, 2031 or Thu, Jan 30, 2031')
})

test('Today speaks of a festival only from the day before to its last day', () => {
  const near = (day: string) => festivalsNear(day, [split]).length
  expect(['2026-09-01', '2026-09-02', '2026-09-04', '2026-09-05'].map(near)).toEqual([0, 1, 1, 0])
  expect(upcomingFestivals('2026-09-05', [open, split])).toEqual([open])
})

test('Smarta days agree with a published calendar for cities in three other parts of the world', () => {
  for (const { place, days } of cities2026) {
    const list = [...festivals(2026, 2026, place)]
    for (const [id, day] of days) {
      const ours = daysOf(list, id, '2026', 'smarta')
      expect(ours, `${id} in ${place.timeZone}`).toContain(day)
      expect(ours, `${id} in ${place.timeZone}`).toHaveLength(1)
    }
  }
})

test('days that go by a star agree with published calendars', () => {
  for (const { source, place, days } of byStar) {
    const years = days.map(([, day]) => Number(day.slice(0, 4)))
    const list = [...festivals(Math.min(...years), Math.max(...years), place)]
    for (const [id, day] of days) expect(daysOf(list, id, day.slice(0, 4), 'smarta'), `${id} in ${source}`).toEqual([day])
  }
})

test('every festival is found from the far north to the far south', () => {
  for (const latitude of [65.5, 0, -54.8]) {
    const list = [...festivals(2026, 2028, { latitude, longitude: 25, timeZone: 'Europe/Helsinki' })]
    expect(new Set(list.map(({ id }) => id)).size, String(latitude)).toBe(11)
  }
})

test('calendar entries have lasting, separate ids and say when a day is not settled', () => {
  const all = festivalEvents(allFestivals, 'Dallas')
  expect(new Set(all.map(({ id }) => id)).size).toBe(all.length)
  expect(festivalEvents([split], 'Dallas').map(({ id, date, title }) => [id, date, title])).toEqual([
    ['festival-janmashtami-2026-smarta', '2026-09-03', 'Śrī Kṛṣṇa Janmāṣṭamī (Smarta)'],
    ['festival-janmashtami-2026-vaishnava', '2026-09-04', 'Śrī Kṛṣṇa Janmāṣṭamī (Vaishnava)'],
  ])
  expect(festivalEvents([open], 'Dallas').map(({ title }) => title)).toEqual([
    'Bhīṣma Aṣṭamī (Smarta, possible day)', 'Bhīṣma Aṣṭamī (Smarta, possible day)',
  ])
})
