import { expect, test } from 'vitest'
import { allDates, daysBetween, reasons, today, upcoming, whenIs, writeDate, type Ekadashi } from '../../../app/ekadashi/calendar'

const same: Ekadashi = { name: 'Saphalā', smarta: '2027-01-02', vaishnava: '2027-01-02' }
const split: Ekadashi = { name: 'Mokṣadā', smarta: '2026-12-19', vaishnava: '2026-12-20', reason: 'short-dvadashi' }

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
