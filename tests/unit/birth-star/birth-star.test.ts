import { expect, test } from 'vitest'
import { moonAt, stayAt, whenStarBegins } from '../../../app/almanac/moon'
import { birthStar, instantsAt } from '../../../app/birth-star/birth'
import { quarterName, starName, stars, verseFor } from '../../../app/birth-star/stars'
import { findVerse } from '../../../app/lib/text'
import { charts, starEnds, swissEphemeris } from './published'

const MINUTE = 60_000
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

test('the moon is where the Swiss Ephemeris puts it, from 1910 to 2034', () => {
  // The moon needs about two seconds for each arcsecond, so this is within 25 seconds of time.
  for (const [utc, degrees] of swissEphemeris) expect(apart(moonAt(Date.parse(utc)), degrees) * 3600, utc).toBeLessThan(12)
})

test('stars end when a published almanac says', () => {
  expect(starEnds).toHaveLength(31)
  for (const [star, ends] of starEnds) {
    const published = Date.parse(`${ends}+05:30`)
    const ours = whenStarBegins((star + 1) % 27, published)
    expect(Math.abs(ours - published), `${stars[star]!.name} ${ends}`).toBeLessThan(MINUTE)
    expect(Math.floor(stayAt(published - 2 * MINUTE).quarter / 4), ends).toBe(star)
    expect(Math.floor(stayAt(published + 2 * MINUTE).quarter / 4), ends).toBe((star + 1) % 27)
  }
})

test('published birth charts give the same star and quarter', () => {
  for (const { date, time, timeZone, star, quarter, degrees } of charts) {
    const answer = birthStar(date, time, timeZone)
    if (answer.kind !== 'known') throw new Error(`${date} is ${answer.kind}`)
    const { reading } = answer
    expect([starName(reading.quarter), (reading.quarter % 4) + 1], date).toEqual([star, quarter])
    expect(apart(moonAt(reading.at), degrees), date).toBeLessThan(0.02)
    expect(reading.from).toBeLessThanOrEqual(reading.at)
    expect(reading.to).toBeGreaterThan(reading.at)
    expect(reading.star.from).toBeLessThanOrEqual(reading.from)
    expect(reading.star.to).toBeGreaterThanOrEqual(reading.to)
  }
})

test('the clocks of that place and date are used', () => {
  const at = (local: string, zone: string) => instantsAt(local, zone).map((time) => new Date(time).toISOString().slice(0, 16))
  expect(at('1990-07-04T10:12', 'Europe/Berlin')).toEqual(['1990-07-04T08:12'])
  expect(at('1980-01-15T12:00', 'America/Chicago')).toEqual(['1980-01-15T18:00'])
  expect(at('1974-01-15T12:00', 'America/Chicago')).toEqual(['1974-01-15T17:00']) // Summer time all year.
  expect(at('1943-06-01T12:00', 'Asia/Kolkata')).toEqual(['1943-06-01T05:30']) // War time.
  expect(at('1980-06-01T12:00', 'Asia/Singapore')).toEqual(['1980-06-01T04:30']) // Before 1982.
  expect(at('1985-06-01T12:00', 'Asia/Kathmandu')).toEqual(['1985-06-01T06:30']) // Before 1986.
  expect(at('2026-11-01T01:30', 'America/Chicago')).toEqual(['2026-11-01T06:30', '2026-11-01T07:30'])
  expect(at('2026-03-08T02:30', 'America/Chicago')).toEqual([])
})

test('a time that the clocks skipped, or showed twice, is not guessed', () => {
  expect(birthStar('2026-03-08', '02:30', 'America/Chicago').kind).toBe('skipped')
  const found = new Set<string>()
  for (let year = 1970; year < 2027; year++)
    for (let day = 24; day < 32; day++) {
      const date = `${year}-10-${day}`
      if (instantsAt(`${date}T01:30`, 'America/Chicago').length < 2) continue
      const answer = birthStar(date, '01:30', 'America/Chicago')
      found.add(answer.kind)
      if (answer.kind === 'twice') expect(answer.readings[0].quarter).not.toBe(answer.readings[1].quarter)
    }
  expect([...found].sort()).toEqual(['known', 'twice'])
})

test('without a time, every quarter of that date is listed', () => {
  const answer = birthStar('2026-12-23', undefined, 'Asia/Kolkata')
  if (answer.kind !== 'day') throw new Error(answer.kind)
  const { stays } = answer
  expect([...new Set(stays.map(({ quarter }) => starName(quarter)))]).toEqual(['Rohiṇī', 'Mṛgaśīrṣa'])
  expect(stays[0]!.from).toBeLessThanOrEqual(Date.parse('2026-12-23T00:00+05:30'))
  expect(stays.at(-1)!.to).toBeGreaterThanOrEqual(Date.parse('2026-12-24T00:00+05:30'))
  stays.slice(1).forEach((stay, i) => {
    expect(stay.from).toBe(stays[i]!.to)
    expect(stay.quarter).toBe((stays[i]!.quarter + 1) % 108)
  })
})

test('old clocks and other ayanamsas are named only where they change the answer', () => {
  let changed = 0
  for (let day = 1; day <= 28; day++) {
    const answer = birthStar(`1947-02-${String(day).padStart(2, '0')}`, '09:00', 'Asia/Kolkata')
    if (answer.kind !== 'known') throw new Error(answer.kind)
    const { reading } = answer
    for (const { quarter } of [...reading.others, ...reading.clocks]) expect(quarter).not.toBe(reading.quarter)
    // Kolkata read 9:00 about 23 minutes before the rest of India did, and Mumbai 39 minutes after it.
    if (reading.at - reading.from < 23 * MINUTE) expect(reading.clocks.map(({ why }) => why)).toContain('kolkata')
    if (reading.to - reading.at < 39 * MINUTE) expect(reading.clocks.map(({ why }) => why)).toContain('mumbai')
    changed += reading.clocks.length
  }
  expect(changed).toBeGreaterThan(0)
  const modern = birthStar('1990-07-04', '10:12', 'Europe/Berlin')
  expect(modern.kind === 'known' && modern.reading.clocks).toEqual([])
})

test('the 108 quarters lead to 108 different verses', () => {
  expect(stars).toHaveLength(27)
  const verses = Array.from({ length: 108 }, (_, quarter) => verseFor(quarter))
  expect(new Set(verses).size).toBe(108)
  for (const id of verses) expect(findVerse(id), id).toBeTruthy()
  expect(findVerse(verses[0]!)!.verse.lines[0]!.printed).toMatch(/^viśvaṃ viṣṇur/)
  expect(findVerse(verses[107]!)!.verse.lines[0]!.printed).toMatch(/^vanamālī gadī/)
  expect(`${starName(14)}, ${quarterName(14)}`).toBe('Rohiṇī, third quarter')
})
