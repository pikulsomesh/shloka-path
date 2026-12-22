import { expect, test } from 'vitest'
import saved from '../../../content/ekadashi/dallas.json'
import { breaksOn, daysBetween, reasons, today, upcoming, whenIs, writeDate, writeWindow, type Ekadashi } from '../../../app/ekadashi/calendar'

const allDates = saved as Ekadashi[]

const same: Ekadashi = { name: 'Saphalā', smarta: '2027-01-02', vaishnava: '2027-01-02', breakFast: { smarta: ['2027-01-03T13:33', '2027-01-03T15:32'], vaishnava: ['2027-01-03T11:12', '2027-01-03T17:33'] } }
const split: Ekadashi = { name: 'Mokṣadā', smarta: '2026-12-19', vaishnava: '2026-12-20', reason: 'short-dvadashi', breakFast: { smarta: ['2026-12-20T14:07', '2026-12-20T15:24'], vaishnava: ['2026-12-21T07:26', '2026-12-21T10:45'] } }

test('counts down to the first of the two days', () => {
  expect(whenIs(same, '2026-12-21')).toBe('in 12 days')
  expect(whenIs(same, '2027-01-01')).toBe('tomorrow')
  expect(whenIs(same, '2027-01-02')).toBe('today')
  expect(whenIs(split, '2026-12-18')).toBe('tomorrow')
  expect(whenIs(split, '2026-12-19')).toBe('today for Smartas')
  expect(whenIs(split, '2026-12-20')).toBe('today for Vaishnavas')
})

test('an Ekadashi stays until its later day is over', () => {
  expect(upcoming('2026-12-20', [split, same])[0]).toBe(split)
  expect(upcoming('2026-12-21', [split, same])[0]).toBe(same)
  expect(upcoming('2027-01-03', [split, same])).toEqual([])
})

test('days are counted across a clock change and written in full', () => {
  expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2)
  expect(today(new Date(2027, 0, 2, 23, 59))).toBe('2027-01-02')
  expect(writeDate('2027-01-02')).toBe('Saturday, January 2')
  expect(writeDate('2027-01-02', 'short')).toBe('Sat, Jan 2, 2027')
})

test('every reason in the saved dates has an explanation', () => {
  for (const { reason } of allDates) if (reason) expect(reasons[reason]).toBeTruthy()
})

test('finds the fasts to break on a day and writes their times', () => {
  expect(breaksOn('2026-12-20', [split, same]).map(({ tradition }) => tradition)).toEqual(['smarta'])
  expect(breaksOn('2027-01-03', [split, same]).map(({ tradition }) => tradition)).toEqual(['smarta', 'vaishnava'])
  expect(breaksOn('2027-01-02', [split, same])).toEqual([])
  expect(writeWindow(same.breakFast.smarta)).toBe('1:33 PM to 3:32 PM')
  expect(writeWindow(same.breakFast.vaishnava, true)).toBe('Sun, Jan 3, 11:12 AM to 5:33 PM')
})
