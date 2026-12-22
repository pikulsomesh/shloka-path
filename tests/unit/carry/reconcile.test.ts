import { expect, it } from 'vitest'
import { reconcile, storedEntries, withoutRemoved, type Agreed } from '../../../app/carry/reconcile'
import { emptyProgress, mergeProgress, type SavedEvent, type SavedProgress } from '../../../app/progress/format'
import { needsBackup } from '../../../app/progress/progress.svelte'
import { streak } from '../../../app/progress/streak'

const here = (value: string | null) => new Map(value === null ? [] : [['a', value]])
const there = (value: string | null) => new Map([['a', { value, at: 1 }]])
const agreed = (value: string | null): Record<string, Agreed> => ({ a: { stored: value, local: value } })
const outcome = (...args: Parameters<typeof reconcile>) => {
  const { send, receive } = reconcile(...args)
  return { ...(send.size && { send: send.get('a') }), ...(receive.size && { receive: receive.get('a') }) }
}

it.each([
  ['what this browser had before sync is sent', here('1'), new Map(), {}, { send: '1' }],
  ['what another device had is received', here(null), there('1'), {}, { receive: '1' }],
  ['a change here is sent', here('2'), there('1'), agreed('1'), { send: '2' }],
  ['a removal here is sent', here(null), there('1'), agreed('1'), { send: null }],
  ['a change there is received', here('1'), there('2'), agreed('1'), { receive: '2' }],
  ['a removal there is received', here('1'), there(null), agreed('1'), { receive: null }],
  ['deleting all data on another device is received', here('1'), new Map(), agreed('1'), { receive: null }],
  ['nothing happens when both are the same', here('1'), there('1'), {}, {}],
  ['what was removed before this browser joined is kept here and sent', here('1'), there(null), {}, { send: '1' }],
  ['a different value from before this browser joined gives way', here('1'), there('2'), {}, { receive: '2' }],
  ['a change here wins over one there', here('3'), there('2'), agreed('1'), { send: '3' }],
])('%s', (_, local, stored, before, expected) => {
  expect(outcome(local, stored, before)).toEqual(expected)
})

it('holds back a moving place, and lets a change from another device go first', () => {
  const wait = () => true
  expect(outcome(here('2'), there('1'), agreed('1'), wait)).toEqual({})
  expect(reconcile(here('2'), there('1'), agreed('1'), wait).agreed).toEqual(agreed('1'))
  expect(outcome(here('3'), there('2'), agreed('1'), wait)).toEqual({ receive: '2' })
})

it('settles when this version writes a value differently from how it arrived', () => {
  const before = { a: { stored: 'new form', local: 'old form' } }
  expect(outcome(here('old form'), there('new form'), before)).toEqual({})
})

const keep = (id: string, at: number, name: string, value: string | null): SavedEvent =>
  ({ id, at, day: `2026-12-${String(at).padStart(2, '0')}`, kind: 'keep', name, value })
const saved = (...events: SavedEvent[]): SavedProgress => mergeProgress({ ...emptyProgress(), events }, emptyProgress())

it('takes the newest value of each name, whichever device it came from', () => {
  const progress = saved(keep('x', 3, 'favourite/v', null), keep('y', 2, 'favourite/v', '2'), keep('z', 1, 'list/own', 'l'))
  progress.settings = { readingPlace: { value: 'v7', at: 9 }, theme: { value: 'dark', at: 9 }, ekadashiView: { value: 4, at: 9 } }
  expect(Object.fromEntries([...storedEntries(progress)].map(([name, { value }]) => [name, value]))).toEqual({
    'favourite/v': null, 'list/own': 'l', readingPlace: 'v7',
  })
})

it('leaves what was taken off out of an exported file', () => {
  const other: SavedEvent = { id: 'o', at: 4, day: '2026-12-04', kind: 'reading', text: 'vsn' }
  const progress = saved(keep('a', 1, 'favourite/v', '1'), keep('b', 2, 'favourite/v', null), keep('c', 1, 'list/l', 'old'), keep('d', 3, 'list/l', 'new'), other)
  expect(withoutRemoved(progress).events.map(({ id }) => id)).toEqual(['d', 'o'])
})

it('does not count favourites as practice', () => {
  const events = Array.from({ length: 9 }, (_, i) => keep(`k${i}`, i + 1, 'favourite/v', String(i)))
  expect(needsBackup(events, 0)).toBe(false)
  expect(streak(events, '2026-12-09').days).toBe(0)
})
