import { expect, test } from 'vitest'
import { choices, fastest } from '../../app/coach/speed.ts'

test('tries only what the device and the browser allow', () => {
  expect(choices(8, true)).toEqual([1, 2, 4, 6, 8])
  expect(choices(16, true)).toEqual([1, 2, 4, 6, 8, 12])
  expect(choices(4, true)).toEqual([1, 2, 4])
  expect(choices(8, false)).toEqual([1])
})

test('takes the fastest, and fewer threads when it is close', () => {
  expect(fastest([{ threads: 1, ms: 3000 }, { threads: 4, ms: 900 }, { threads: 8, ms: 1400 }])).toBe(4)
  expect(fastest([{ threads: 1, ms: 3000 }, { threads: 4, ms: 900 }, { threads: 6, ms: 880 }])).toBe(4)
})
