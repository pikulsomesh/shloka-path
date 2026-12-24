import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { toWav } from '../../app/coach/audio.ts'
import { toDevanagari } from '../../app/lib/sanskrit.ts'
import { folder, speak, testModel } from './speech-model/index.ts'

const first = 'viśvaṃ viṣṇurvaṣaṭkāro bhūtabhavyabhavatprabhuḥ'
let host: Server
let asked: string[] = []

test.beforeAll(async () => {
  // Stands in for Hugging Face.
  host = createServer((request, response) => {
    asked.push(request.url!)
    response.setHeader('access-control-allow-origin', '*')
    response.end(readFileSync(folder + request.url!.slice(1)))
  })
  await new Promise<void>((resolve) => host.listen(0, () => resolve()))
})
test.afterAll(() => host.close())
test.beforeEach(() => void (asked = []))

/** Read from the settings of the test, because the page may be reloading itself just now. */
const onOneCore = () => /iPhone|iPad/.test(test.info().project.use.userAgent ?? '')

/** The page opens a second time, at an address where it may use several processor cores. */
async function open(page: Page, address = './#/speech-test') {
  await page.addInitScript((model) => {
    globalThis.speechTestModel = model
  }, testModel(`http://localhost:${(host.address() as AddressInfo).port}/`))
  await page.goto(address)
  // iPhones and iPads stay on one core, so they stay at the normal address.
  if (!onOneCore()) await page.waitForURL(/isolated/)
  await page.waitForLoadState()
  await expect(page.getByRole('heading', { name: 'Speech checking trial' })).toBeVisible()
}

async function say(page: Page, roman: string) {
  const sound = speak([...toDevanagari(roman).replaceAll(' ', '')])
  const input = page.getByLabel('One line of chanting')
  await expect(input).toBeEnabled()
  await input.setInputFiles({ name: 'line.wav', mimeType: 'audio/wav', buffer: Buffer.from(toWav(sound)) })
}
const verdicts = (page: Page) => page.locator('.syllables button').evaluateAll((all) => all.map((b) => b.getAttribute('data-verdict')))

test('is not linked from the app, and downloads nothing until asked', async ({ page }) => {
  for (const name of ['today', 'read', 'settings', 'status', 'credits']) {
    await page.goto(`./#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('a[href*="speech-test"]')).toHaveCount(0)
  }
  await open(page)
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeDisabled()
  expect(asked).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('scores a line, counts the results and keeps no sound', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()))
  await open(page)
  await page.getByRole('button', { name: 'Download the model' }).click()
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeEnabled()
  await page.getByText('Use a sound file instead').click()

  await say(page, first)
  await expect(page.locator('.syllables button')).toHaveCount(16)
  expect(await verdicts(page)).toEqual(Array(16).fill('good'))

  await page.getByRole('radio', { name: 'With a mistake' }).check()
  await expect(page.locator('mark')).toHaveText('karo')
  await say(page, first.replace('kāro', 'karo'))
  const slip = page.getByRole('button', { name: 'kā, practise, said wrongly' })
  await expect(slip).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('sounded like ka')).toBeVisible()
  await expect(page.getByRole('row', { name: /Correct syllables marked wrong/ })).toContainText('0%')
  await expect(page.getByRole('row', { name: /Mistakes caught/ })).toContainText('100%')

  // Said correctly after all, so the mark now counts against the scoring.
  await slip.click()
  await expect(page.getByRole('row', { name: /Correct syllables marked wrong/ })).toContainText('3.1%')
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((db) => db.name))).not.toContain('shloka-path-speech')
  expect(sent).toEqual([])

  await page.reload()
  await expect(page.getByText('2 of 40 lines recorded')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start the model' })).toBeVisible()
})

test('keeps recordings only when asked, and deletes everything', async ({ page }) => {
  await open(page)
  await page.getByLabel(/Keep my recordings/).check()
  await page.getByRole('button', { name: 'Download the model' }).click()
  await page.getByText('Use a sound file instead').click()
  await say(page, first)
  await expect(page.getByText('1 of 40 lines recorded')).toBeVisible()
  await expect(page.getByText(/^Scored in/)).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save the results file' }).click()
  const file = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
  expect(file.takes['good-1-1'].result.syllables).toHaveLength(16)
  expect(file.sounds['good-1-1']).toMatch(/^data:audio\/wav;base64,/)

  await page.getByRole('button', { name: 'Delete everything' }).click()
  await page.getByRole('button', { name: 'Yes, delete everything' }).click()
  await expect(page.getByText('0 of 40 lines recorded')).toBeVisible()
  await expect(page.getByText(/are deleted from this device/)).toBeVisible()
  expect(await page.evaluate(async () => (await caches.keys()).filter((name) => name.includes('speech')))).toEqual([])
})

test('records from the microphone', async ({ page, browserName, context }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium has a pretend microphone.')
  await context.grantPermissions(['microphone'])
  // A plain tone stands in for a voice, so the page must decline to judge it.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      ;(globalThis as Record<string, unknown>).asked = constraints
      const audio = new AudioContext()
      const tone = audio.createOscillator()
      const out = audio.createMediaStreamDestination()
      tone.connect(out)
      tone.start()
      return out.stream
    }
  })
  await open(page)
  await page.getByRole('button', { name: 'Download the model' }).click()
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  const stop = page.getByRole('button', { name: 'Stop and score' })
  await expect(stop).toBeVisible()
  await page.waitForTimeout(1500)
  await stop.click()
  await expect(page.getByText('could not be lined up with the text')).toBeVisible()
  expect(new Set(await verdicts(page))).toEqual(new Set(['unclear']))
  await expect(page.getByLabel('Your recording')).toBeVisible()
  expect(await page.evaluate(() => (globalThis as Record<string, unknown>).asked)).toMatchObject({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  })
})

async function timed(page: Page) {
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true)
  await page.getByRole('button', { name: 'Download the model' }).click()
  const rows = page.locator('.speed tbody tr')
  await expect(rows.first()).toBeVisible({ timeout: 20_000 })
  expect(await rows.count()).toBeGreaterThan(1)
  await expect(page.locator('.speed')).toContainText('in use')
}

test('times the model on several cores, and leaves the rest of the app alone', async ({ page }) => {
  test.skip(onOneCore(), 'iPhones and iPads use one core.')
  await open(page)
  await timed(page)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  await page.waitForURL((url) => !url.search)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(false)
})

test('Chrome keeps sign-in pop-ups and works offline while it uses several cores', async ({ page, browserName, context }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium knows this header.')
  await open(page)
  // Sign-in works like this: a window from another site opens and answers.
  await context.route('https://sign-in.test/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<script>opener.postMessage("signed in", "*")</script>' }),
  )
  const answer = await page.evaluate(
    () =>
      new Promise((resolve) => {
        addEventListener('message', ({ data, origin }) => data === 'signed in' && resolve([origin, popup!.closed]))
        const popup = window.open('https://sign-in.test/')
      }),
  )
  expect(answer).toEqual(['https://sign-in.test', false])

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Speech checking trial' })).toBeVisible()
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true)
})

test('the strict headers for Safari and Firefox work too', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Other browsers get them in the tests above.')
  await page.goto('./')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await open(page, './?isolated=strict#/speech-test')
  await timed(page)
})

test('says so when a device has too little memory, or could not start the model before', async ({ page }) => {
  const memory = (gb: number | undefined) =>
    page.addInitScript((value) => Object.defineProperty(navigator, 'deviceMemory', { value, configurable: true }), gb)
  await memory(2)
  await page.goto('./#/speech-test')
  await expect(page.getByText('Not on this device.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download the model' })).toHaveCount(0)

  await memory(4)
  await page.reload()
  await expect(page.getByText('may not be enough')).toBeVisible()

  // The mark that a page leaves when the device shuts it down.
  await page.evaluate(() => localStorage.setItem('shloka-path-speech-starting', '1'))
  await page.reload()
  await expect(page.getByText('closed while the model was starting')).toBeVisible()
  await page.getByRole('button', { name: 'Try again anyway' }).click()
  await expect(page.getByRole('button', { name: 'Download the model' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Download the model' })).toBeVisible()
})

test('loads the model only once where memory is short', async ({ page }) => {
  await page.addInitScript(
    (model) => {
      globalThis.speechTestModel = model
      Object.defineProperty(navigator, 'deviceMemory', { value: 4 })
    },
    testModel(`http://localhost:${(host.address() as AddressInfo).port}/`),
  )
  let workers = 0
  page.on('worker', (worker) => worker.url().includes('listen.worker') && workers++)
  await page.goto('./#/speech-test')
  await page.getByRole('button', { name: 'Download the model' }).click()
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeEnabled()
  await expect(page.locator('.speed tbody tr')).toHaveCount(1)
  expect(workers).toBe(1)
  expect(new URL(page.url()).search).toBe('')
})
