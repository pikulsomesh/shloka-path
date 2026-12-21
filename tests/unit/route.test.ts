import { expect, test } from 'vitest'
import { parseRoute } from '../../app/lib/route'

test('reads pages and what follows them', () => {
  expect(parseRoute('#/credits')).toEqual({ page: 'credits', rest: [] })
  expect(parseRoute('#/status/a/b')).toEqual({ page: 'status', rest: ['a', 'b'] })
})

test('falls back to Today', () => {
  for (const hash of ['', '#', '#/', '#/nowhere']) expect(parseRoute(hash).page).toBe('today')
})
