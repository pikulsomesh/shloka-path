import { expect, test, vi } from 'vitest'
import { noteArrival, takeArrival } from '../../../app/lib/local'

test('what arrives before a page is open waits for it, once', () => {
  vi.stubGlobal('dispatchEvent', () => true)
  noteArrival(['place'])
  expect(takeArrival('view')).toBe(false)
  expect(takeArrival('place')).toBe(true)
  expect(takeArrival('place')).toBe(false)
  vi.unstubAllGlobals()
})
