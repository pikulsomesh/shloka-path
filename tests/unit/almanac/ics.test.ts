import { expect, test } from 'vitest'
import { instantAt, localTimeAt, minutesAhead } from '../../../app/almanac/clock'
import { calendarFile } from '../../../app/almanac/ics'
import { ekadashiEvents, numberOf } from '../../../app/ekadashi/events'
import type { Ekadashi } from '../../../app/ekadashi/calendar'
import { DALLAS, ekadashis } from '../../../app/almanac/calculate'

const saphala: Ekadashi = {
  name: 'Saphalā', smarta: '2027-01-02', vaishnava: '2027-01-02',
  breakFast: { smarta: ['2027-01-03T07:31', '2027-01-03T09:30'], vaishnava: ['2027-01-03T07:31', '2027-01-03T10:50'] },
}
const mumbai = { name: 'Mumbai', timeZone: 'Asia/Kolkata' }

test('local times become instants, also across a clock change', () => {
  expect(new Date(instantAt('2027-01-03T07:31', 'Asia/Kolkata')).toISOString()).toBe('2027-01-03T02:01:00.000Z')
  expect(new Date(instantAt('2027-03-13T18:00', 'America/Chicago')).toISOString()).toBe('2027-03-14T00:00:00.000Z')
  expect(new Date(instantAt('2027-03-14T18:00', 'America/Chicago')).toISOString()).toBe('2027-03-14T23:00:00.000Z')
  expect(localTimeAt(Date.UTC(2027, 0, 1, 20, 5, 40), 'Asia/Kolkata')).toBe('2027-01-02T01:35')
  expect(minutesAhead('Asia/Kathmandu', Date.UTC(2027, 0, 1))).toBe(345)
  expect(minutesAhead('Asia/Kolkata', Date.UTC(2027, 0, 1, 5, 0, 45))).toBe(330)
})

test('one tradition gives the evening before, the day and the time to break the fast', () => {
  const events = ekadashiEvents([saphala], 'smarta', mumbai)
  expect(events.map(({ date, title }) => [date, title])).toEqual([
    ['2027-01-01', 'Tomorrow is Saphalā Ekadashi'],
    ['2027-01-02', 'Saphalā Ekadashi'],
    ['2027-01-03', 'Break the Saphalā Ekadashi fast'],
  ])
  expect(new Date(events[0]!.from!).toISOString()).toBe('2027-01-01T12:30:00.000Z')
})

test('with both traditions, a shared day appears once and different days are named', () => {
  expect(ekadashiEvents([saphala], 'both', mumbai).map(({ title }) => title)).toEqual([
    'Tomorrow is Saphalā Ekadashi', 'Saphalā Ekadashi',
    'Break the Saphalā Ekadashi fast (Smarta)', 'Break the Saphalā Ekadashi fast (Vaishnava)',
  ])
  const apart = { ...saphala, vaishnava: '2027-01-03' }
  expect(ekadashiEvents([apart], 'both', mumbai).map(({ title }) => title)).toContain('Tomorrow is Saphalā Ekadashi (Vaishnava)')
})

test('an Ekadashi has the same number in every city, and no two share one', { timeout: 30_000 }, () => {
  const numbers = (place: typeof DALLAS) => [...ekadashis(2026, 2031, place)].map(numberOf)
  const dallas = numbers(DALLAS)
  expect(dallas).toEqual(dallas.map((_, i) => dallas[0]! + i))
  expect(numbers({ latitude: -36.85, longitude: 174.76, timeZone: 'Pacific/Auckland' })).toEqual(dallas)
})

test('the file follows the calendar format', () => {
  const text = calendarFile(ekadashiEvents([saphala], 'both', mumbai), 'Ekadashi, Mumbai', Date.UTC(2026, 11, 22))
  expect(text).toMatch(/^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/)
  expect(text).toMatch(/END:VCALENDAR\r\n$/)
  expect(text).toContain('X-WR-CALNAME:Ekadashi\\, Mumbai\r\n')
  expect(text).toContain('DTSTART;VALUE=DATE:20270102\r\nDTEND;VALUE=DATE:20270103\r\n')
  expect(text).toContain('DTSTART:20270103T020100Z\r\nDTEND:20270103T040000Z\r\n')
  for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(text.replace(/\r\n /g, '')).toContain('DESCRIPTION:Calculated for Mumbai. If your temple gives another day\\, follow your temple.\r\n')
  const ids = text.match(/UID:.+/g)!
  expect(new Set(ids).size).toBe(ids.length)
})
