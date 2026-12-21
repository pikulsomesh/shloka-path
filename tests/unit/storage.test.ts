import { afterEach, expect, test, vi } from 'vitest'
import { dataKept, keepData, spaceUsed } from '../../app/offline/storage'

afterEach(() => vi.unstubAllGlobals())

function browser(persisted: boolean, agrees: boolean) {
  const persist = vi.fn(async () => agrees)
  vi.stubGlobal('navigator', { storage: { persisted: async () => persisted, persist } })
  return persist
}

test('asks only when the data is not already kept', async () => {
  const persist = browser(true, true)
  expect(await keepData()).toBe('kept')
  expect(persist).not.toHaveBeenCalled()
})

test('reports the answer', async () => {
  browser(false, true)
  expect(await keepData()).toBe('kept')
  browser(false, false)
  expect(await keepData()).toBe('may-be-cleared')
})

test('checking never asks', async () => {
  const persist = browser(false, true)
  expect(await dataKept()).toBe('may-be-cleared')
  expect(persist).not.toHaveBeenCalled()
})

test('reports the space used', async () => {
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ usage: 5, quota: 100 }) } })
  expect(await spaceUsed()).toEqual({ usage: 5, quota: 100 })
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({}) } })
  expect(await spaceUsed()).toBeUndefined()
})

test.each([
  ['missing', {}],
  ['failing', { storage: { persisted: () => Promise.reject(new Error()), estimate: () => Promise.reject(new Error()) } }],
])('never throws when storage is %s', async (_, value) => {
  vi.stubGlobal('navigator', value)
  expect(await keepData()).toBe('unknown')
  expect(await dataKept()).toBe('unknown')
  expect(await spaceUsed()).toBeUndefined()
})
