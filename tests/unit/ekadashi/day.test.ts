import { expect, test } from 'vitest'
import type { Ekadashi } from '../../../app/ekadashi/calendar'
import { customs, padma } from '../../../app/ekadashi-day/customs'
import { fastDays, fastToGuide, partNow, shiftDay } from '../../../app/ekadashi-day/day'
import { fitsMetre } from '../../../app/lib/metre'
import { countSyllables, pieceProblem } from '../../../app/lib/sanskrit'
import { findVerse } from '../../../app/lib/text'
import allDates from '../../../content/ekadashi/dallas.json'
import verses from '../../../content/ekadashi/day-verses.json'
import stories from '../../../content/ekadashi/stories.json'
import { comparable, join, joinAll } from '../../../tools/sandhi'

const window = (day: string): [string, string] => [`${day}T08:00`, `${day}T10:00`]
const one: Ekadashi = { name: 'One', smarta: '2027-01-02', vaishnava: '2027-01-02', breakFast: { smarta: window('2027-01-03'), vaishnava: window('2027-01-03') } }
const two: Ekadashi = { name: 'Two', smarta: '2027-01-17', vaishnava: '2027-01-18', breakFast: { smarta: window('2027-01-18'), vaishnava: window('2027-01-19') } }

test('the guide stays with an Ekadashi until its fast is broken', () => {
  const guide = (day: string, keeps: 'both' | 'smarta' | 'vaishnava') => fastToGuide(day, keeps, [one, two])?.name
  expect(guide('2027-01-03', 'both')).toBe('One')
  expect(guide('2027-01-04', 'both')).toBe('Two')
  expect(guide('2027-01-19', 'both')).toBe('Two')
  expect(guide('2027-01-19', 'smarta')).toBeUndefined()
  expect(guide('2027-01-19', 'vaishnava')).toBe('Two')
})

test('the open part follows the clock', () => {
  const part = (day: string, hour: number) => partNow(one, 'both', day, hour)
  expect(part('2026-12-22', 9)).toBe('before')
  expect(part('2027-01-01', 20)).toBe('before')
  expect(part('2027-01-02', 6)).toBe('morning')
  expect(part('2027-01-02', 13)).toBe('day')
  expect(part('2027-01-02', 21)).toBe('night')
  expect(part('2027-01-03', 7)).toBe('after')
  expect(partNow(two, 'both', '2027-01-18', 6)).toBe('morning')
  expect(partNow(two, 'smarta', '2027-01-18', 6)).toBe('after')
})

test('days are shown for the chosen tradition', () => {
  expect(fastDays(two, 'both')).toEqual(['2027-01-17', '2027-01-18'])
  expect(fastDays(two, 'vaishnava')).toEqual(['2027-01-18'])
  expect(shiftDay('2027-01-01', -1)).toBe('2026-12-31')
})

test('every Ekadashi in the dates has an entry, and every chapter link stands in order', () => {
  expect(Object.keys(stories).sort()).toEqual([...new Set(allDates.map(({ name }) => name))].sort())
  expect(padma(38).href).toMatch(/doc365615\.html$/)
  expect(padma(63).href).toMatch(/doc365640\.html$/)
  for (const story of Object.values(stories)) if ('text' in story) expect(findVerse(story.text)).toBeDefined()
})

test('every link is safe, and every list of customs names a source', () => {
  for (const list of Object.values(customs)) {
    expect(list.some(({ from }) => from.length > 0)).toBe(true)
    for (const { from } of list) for (const { href } of from) expect(href).toMatch(/^(https:\/\/|#\/)/)
  }
})

const lines = Object.values(verses).flatMap(({ id, metre, lines }) => lines.map((line) => ({ ...line, id, metre })))

test.for(lines)('$id: $printed keeps the rules for verses', ({ printed, easy, words, metre }) => {
  expect(fitsMetre(countSyllables(printed), metre)).toBe(true)
  expect(easy.replaceAll('-', '')).toBe(printed)
  for (const word of easy.split(' ')) expect(pieceProblem(word.split('-'))).toBeNull()
  let text = ''
  let previous = ''
  for (const { parts, form } of words) {
    const whole = joinAll(parts).text
    expect(whole).toBe(form)
    text = text ? join(text, whole, previous).text : whole
    previous = whole
  }
  expect(comparable(text)).toBe(comparable(printed))
})
