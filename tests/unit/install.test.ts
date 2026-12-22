import { expect, test } from 'vitest'
import { guideFor, usualBrowser } from '../../app/help/guides'
import { deviceOf, systems, type Browser, type System } from '../../app/lib/device'

const APPLE = 'AppleWebKit/605.1.15 (KHTML, like Gecko)'
const BLINK = 'AppleWebKit/537.36 (KHTML, like Gecko)'
const agents: [name: string, agent: string, touchPoints: number, system: System, browser: Browser][] = [
  ['Pixel', `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} Chrome/143.0.0.0 Mobile Safari/537.36`, 5, 'android', 'chrome'],
  ['Galaxy phone', `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36`, 5, 'android', 'samsung'],
  ['Galaxy Tab, desktop view', `Mozilla/5.0 (X11; Linux x86_64) ${BLINK} SamsungBrowser/29.0 Chrome/136.0.0.0 Safari/537.36`, 5, 'android', 'samsung'],
  ['Edge on Android', `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0`, 5, 'android', 'edge'],
  ['Firefox on Android', 'Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', 5, 'android', 'firefox'],
  ['iPhone', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Version/26.0 Mobile/15E148 Safari/604.1`, 5, 'iphone', 'safari'],
  ['Chrome on iPhone', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, 5, 'iphone', 'chrome'],
  ['Edge on iPhone', `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Version/18.0 EdgiOS/143.0.0.0 Mobile/15E148 Safari/604.1`, 5, 'iphone', 'edge'],
  ['iPad', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/26.0 Safari/605.1.15`, 5, 'ipad', 'safari'],
  ['Safari on a Mac', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${APPLE} Version/26.0 Safari/605.1.15`, 0, 'mac', 'safari'],
  ['Chrome on a Mac', `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${BLINK} Chrome/143.0.0.0 Safari/537.36`, 0, 'mac', 'chrome'],
  ['Edge on Windows', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${BLINK} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`, 0, 'windows', 'edge'],
  ['Chrome on a touch laptop', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${BLINK} Chrome/143.0.0.0 Safari/537.36`, 10, 'windows', 'chrome'],
  ['Opera on Windows', `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${BLINK} Chrome/143.0.0.0 Safari/537.36 OPR/126.0.0.0`, 0, 'windows', 'opera'],
  ['Firefox on Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0', 0, 'linux', 'firefox'],
  ['Chromebook', `Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) ${BLINK} Chrome/143.0.0.0 Safari/537.36`, 0, 'chromeos', 'chrome'],
]

test.each(agents)('knows %s', (_, agent, touchPoints, system, browser) => {
  expect(deviceOf(agent, { touchPoints })).toMatchObject({ system, browser, insideApp: false })
})

test('knows when the page is open inside another app', () => {
  const instagram = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Mobile/15E148 Instagram 400.0.0`
  const webview = `Mozilla/5.0 (Linux; Android 15; Pixel 10 Pro XL; wv) ${BLINK} Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36`
  expect(guideFor(deviceOf(instagram, { touchPoints: 5 })).title).toBe('Open this page in Safari first')
  expect(guideFor(deviceOf(webview, { touchPoints: 5 })).title).toBe('Open this page in Chrome first')
})

test('every device and browser gets steps of its own system', () => {
  const browsers: Browser[] = ['chrome', 'edge', 'samsung', 'firefox', 'safari', 'opera', 'other']
  for (const system of systems) {
    for (const browser of [...browsers, usualBrowser[system]]) {
      const { steps } = guideFor({ system, browser, insideApp: false })
      const said = steps.join(' ')
      expect(steps.length, `${browser} on ${system}`).toBeGreaterThan(0)
      expect(/Add to Dock/.test(said), `${browser} on ${system}`).toBe(browser === 'safari' && !['iphone', 'ipad', 'android'].includes(system))
      expect(/Home screen/i.test(said), `${browser} on ${system}`).toBe(['iphone', 'ipad', 'android'].includes(system))
    }
  }
})
