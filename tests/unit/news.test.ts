import { expect, test } from 'vitest'
import { releases } from '../../content/news.json'
import { byDay, isNews } from '../../app/help/news.svelte'
import { findVerse } from '../../app/lib/text'

test('releases come newest first, each with its own name and at least one note', () => {
  const dates = releases.map(({ date }) => date)
  expect(dates).toEqual(dates.toSorted().reverse())
  for (const date of dates) expect(new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10)).toBe(date)
  expect(new Set(releases.map(({ id }) => id)).size).toBe(releases.length)
  expect(releases.filter(({ notes }) => notes.length === 0)).toEqual([])
})

test('the notes speak to a reader, and point to verses that exist', () => {
  const notes = releases.flatMap((release) => release.notes)
  expect(new Set(notes.map(({ title }) => title)).size).toBe(notes.length)
  for (const { title, about, href } of notes) {
    expect(`${title} ${about}`).not.toMatch(/milestone|\bM\d\b|pull request|version|release/i)
    const [, verse] = /^#\/(?:read|verse)\/(.+)$/.exec(href) ?? []
    if (verse) expect(findVerse(verse), href).toBeDefined()
  }
})

test('two releases on one day are shown as one list', () => {
  const [a, b, c] = ['a', 'b', 'c'].map((title) => ({ title, about: title, href: '#/read' })) as [never, never, never]
  const days = byDay([
    { id: 'three', date: '2027-01-02', notes: [a] },
    { id: 'two', date: '2027-01-02', notes: [b] },
    { id: 'one', date: '2027-01-01', notes: [c] },
  ])
  expect(days).toEqual([{ date: '2027-01-02', notes: [a, b] }, { date: '2027-01-01', notes: [c] }])
})

test('only somebody who has used the app before is told about something new', () => {
  expect(isNews(null, 'two', false)).toBe(false)
  expect(isNews(null, 'two', true)).toBe(true)
  expect(isNews('one', 'two', true)).toBe(true)
  expect(isNews('two', 'two', true)).toBe(false)
})
