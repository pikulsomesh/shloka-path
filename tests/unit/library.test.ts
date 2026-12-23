import { expect, test } from 'vitest'
import filed from '../../content/library.json'
import { books as longBooks } from '../../app/books/list'
import { books, findBook, soundNote } from '../../app/library/catalog'
import { deities, kinds } from '../../app/library/filing'
import { addressFor, countIn, everything, found, readView, type View } from '../../app/library/filter'
import { parseRoute } from '../../app/lib/route'
import { texts } from '../../app/lib/text'

const mine = { favourites: new Set(['text/lsn']), opened: new Set(['text/vsn', 'text/lsn']) }
const nobody = { favourites: new Set<string>(), opened: new Set<string>() }
const choose = (choices: Partial<View['choices']>, more: Partial<View> = {}): View => ({ ...everything(), ...more, choices: { ...everything().choices, ...choices } })
const ids = (view: View, own = nobody) => found(books, view, own).map(({ id }) => id)

test('every text and every long book is in the Library once, and can be read', () => {
  expect(books).toHaveLength(texts.length + longBooks.length)
  expect(new Set(books.map(({ id }) => id)).size).toBe(books.length)
  expect(books.filter(({ opens }) => !opens.read)).toEqual([])
})

test('every line of content/library.json names a known kind and deity', () => {
  for (const [id, { kind, ...rest }] of Object.entries(filed)) {
    expect(kinds, id).toHaveProperty(kind)
    if ('deity' in rest) expect(deities, id).toHaveProperty(rest.deity)
  }
})

test('a new reader sees the first ones on top', () => {
  expect(books.slice(0, 3).map(({ id }) => id)).toEqual(['text/vsn', 'text/prayers', 'text/madhurashtakam'])
})

test('any choice in a group will do, and every group must fit', () => {
  const names = ids(choose({ kind: ['names'] }))
  const both = ids(choose({ kind: ['names', 'prayers'] }))
  expect(names).toEqual(expect.arrayContaining(['text/vsn', 'text/lsn']))
  expect(both).toEqual(expect.arrayContaining([...names, 'text/prayers']))
  expect(ids(choose({ kind: ['names'], deity: ['devi'] }))).toContain('text/lsn')
  expect(ids(choose({ kind: ['names'], deity: ['devi'] }))).not.toContain('text/vsn')
  expect(ids(choose({ mine: ['favourites'] }), mine)).toEqual(['text/lsn'])
  expect(ids(choose({ mine: ['favourites'] }))).toEqual([])
})

test('only what can be heard is offered for listening', () => {
  const ready = found(books, choose({ sound: ['ready'] }), nobody)
  expect(ready.map(({ id }) => id)).toContain('text/vsn')
  expect(ready.every(({ opens }) => opens.listen)).toBe(true)
  expect(found(books, choose({ sound: ['none'] }), nobody).some(({ opens }) => opens.listen)).toBe(false)
})

test('the count beside a choice is what it gives', () => {
  const view = choose({ deity: ['vishnu'], kind: ['names'] })
  for (const [kind, count] of countIn('kind', books, view, nobody)) expect(ids(choose({ deity: ['vishnu'], kind: [kind as 'names'] }))).toHaveLength(count)
})

test.each(['vishnu', 'visnu', 'विष्णु', 'ବିଷ୍ଣୁ', 'sahasranamam', 'V'])('a title is found by "%s"', (query) => {
  expect(ids(choose({}, { query }))).toContain('text/vsn')
})

test('nothing is found for other words', () => expect(ids(choose({}, { query: 'xylophone' }))).toEqual([]))

test('the order can be changed', () => {
  const titles = found(books, choose({}, { order: 'title' }), nobody).map(({ title }) => title)
  expect(titles.find((title) => !/^\d/.test(title))).toBe('Acyutāṣṭakam')
  const sizes = found(books, choose({}, { order: 'short' }), nobody).map(({ size }) => size)
  expect(sizes).toEqual(sizes.toSorted((a, b) => a - b))
})

test('the address keeps every choice, and leaves out what it does not know', () => {
  const view = choose({ kind: ['puranas', 'epics'], language: ['or'] }, { mode: 'listen', order: 'short', query: 'a/b विष्णु' })
  expect(readView(parseRoute(addressFor(view), ['library']).rest)).toEqual(view)
  expect(readView(['kind=puranas,nonsense', 'constructor=x', 'for=constructor', 'order=x'])).toEqual(choose({ kind: ['puranas'] }))
  expect(addressFor(everything())).toBe('#/library')
})

test('a book under its old or new address stays the same favourite', () => expect(findBook('text/gita')?.text?.id).toBe('gita'))

test('a book of which only some chapters can be heard is not called ready', () => {
  const note = (heard: number, all: number) => soundNote({ ...books[0]!, sound: { heard, all } })
  expect(note(80, 1403)).toBe('Chanting for 80 of 1403 lines')
  expect(note(98, 100)).toBe('Chanting ready, 2 lines missing')
  expect(note(99, 100)).toBe('Chanting ready, 1 line missing')
  expect(note(100, 100)).toBe('Chanting ready')
})
