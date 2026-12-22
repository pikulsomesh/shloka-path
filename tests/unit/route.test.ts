import { expect, test } from 'vitest'
import { parseRoute } from '../../app/lib/route'

const pages = ['today', 'read']

test('reads pages and what follows them', () => {
  expect(parseRoute('#/read', pages)).toEqual({ page: 'read', rest: [] })
  expect(parseRoute('#/read/vsn-names-7/58', pages)).toEqual({ page: 'read', rest: ['vsn-names-7', '58'] })
})

test('survives a stray percent sign', () => {
  expect(parseRoute('#/read/%', pages)).toEqual({ page: 'read', rest: ['%'] })
})

test('falls back to Today', () => {
  for (const hash of ['', '#', '#/', '#/nowhere']) expect(parseRoute(hash, pages).page).toBe('today')
})
