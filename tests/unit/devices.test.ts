import { expect, test } from 'vitest'
import { guides, mayForget } from '../../app/devices/guides'
import { guideFor } from '../../app/help/guides'
import { deviceOf, kinds, systemOfKind, systems, type Hints } from '../../app/lib/device'

const BLINK = 'AppleWebKit/537.36 (KHTML, like Gecko)'
const desktopView = `Mozilla/5.0 (X11; Linux x86_64) ${BLINK} Chrome/143.0.0.0 Safari/537.36`
const kind = (agent: string, hints: Partial<Hints> = {}) => deviceOf(agent, { touchPoints: 5, ...hints }).kind

test('tells Android phones from tablets', () => {
  expect(kind(`Mozilla/5.0 (Linux; Android 10; K) ${BLINK} Chrome/143.0.0.0 Mobile Safari/537.36`, { shortSide: 414 })).toBe('android-phone')
  expect(kind(`Mozilla/5.0 (Linux; Android 10; K) ${BLINK} Chrome/143.0.0.0 Safari/537.36`, { shortSide: 800 })).toBe('android-tablet')
})

test('knows an Android tablet in desktop view, and leaves Linux computers alone', () => {
  expect(kind(desktopView, { touchFirst: true, shortSide: 800 })).toBe('android-tablet')
  expect(kind(desktopView, { touchFirst: true, shortSide: 414 })).toBe('android-phone')
  expect(kind(desktopView, { touchFirst: false, shortSide: 768 })).toBe('linux') // A laptop with a touch screen.
  expect(kind(desktopView, { touchPoints: 0, shortSide: 1080 })).toBe('linux')
})

test('does not guess about a device it does not know', () => {
  const device = deviceOf('Something/1.0', { touchPoints: 0 })
  expect(device).toMatchObject({ kind: 'unknown', system: 'unknown' })
  expect(guideFor(device).steps.join(' ')).toContain('choose your device')
})

test('every system belongs to a kind', () => {
  expect(new Set(kinds.map(systemOfKind))).toEqual(new Set(systems))
  for (const kind of kinds) expect(guides[kind].parts.length).toBeGreaterThan(2)
})

test('warns about lost progress only in Safari, and not in the installed app', () => {
  expect(mayForget('iphone', 'safari', false)).toBe(true)
  expect(mayForget('mac', 'safari', false)).toBe(true)
  expect(mayForget('iphone', 'safari', true)).toBe(false)
  expect(mayForget('mac', 'chrome', false)).toBe(false)
  expect(mayForget('android-phone', 'chrome', false)).toBe(false)
})
