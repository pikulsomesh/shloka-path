import { expect, test } from 'vitest'
import { fitOf } from '../../app/coach/fit.ts'
import { deviceOf } from '../../app/lib/device.ts'

const on = (system: Parameters<typeof fitOf>[0]['system'], memory?: number, died = false) => {
  const { level, threads } = fitOf({ system }, memory, died)
  return `${level} ${threads}`
}

test('gives each kind of device its own setup', () => {
  expect(on('android', 8)).toBe('good measure')
  expect(on('android', 4)).toBe('risky one')
  expect(on('android', 2)).toBe('no one')
  expect(on('android')).toBe('risky one') // Firefox on Android
  expect(on('iphone')).toBe('risky one')
  expect(on('ipad')).toBe('risky one')
  for (const system of ['windows', 'mac', 'linux', 'chromeos'] as const) {
    expect(on(system, 16)).toBe('good measure')
    expect(on(system, 4)).toBe('risky one')
  }
  expect(on('unknown', 8)).toBe('risky one')
  expect(on('mac')).toBe('good measure') // Safari
})

test('does not promise anything after the page has died once', () => {
  expect(on('iphone', undefined, true)).toBe('no one')
  expect(on('windows', 8, true)).toBe('no one')
})

test('always says why when it is not a plain yes', () => {
  for (const memory of [undefined, 1, 2, 4, 8]) {
    const fit = fitOf({ system: 'android' }, memory, false)
    expect(fit.advice === '').toBe(fit.level === 'good')
  }
})

test('an iPad that calls itself a Mac is still treated as an iPad', () => {
  const agent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
  expect(fitOf(deviceOf(agent, { touchPoints: 5 }), undefined, false).threads).toBe('one')
  expect(fitOf(deviceOf(agent, { touchPoints: 0 }), undefined, false).threads).toBe('measure')
})
