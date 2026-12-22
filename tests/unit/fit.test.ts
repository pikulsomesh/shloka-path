import { expect, test } from 'vitest'
import { howManyFit } from '../../app/reader/fit'

test('a page holds as many verses as fit, counted from either end, and never none', () => {
  expect(howManyFit([100, 100, 100], 250, 'start')).toBe(2)
  expect(howManyFit([100, 100, 100], 300, 'start')).toBe(3)
  expect(howManyFit([50, 200, 100], 160, 'start')).toBe(1)
  expect(howManyFit([50, 200, 40, 100], 160, 'end')).toBe(2)
  expect(howManyFit([900, 100], 400, 'start')).toBe(1)
  expect(howManyFit([100, 900], 400, 'end')).toBe(1)
})
