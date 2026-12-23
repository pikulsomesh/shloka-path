import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { toDevanagari } from '../../app/lib/sanskrit.ts'
import { chant, pretendMicrophone } from './microphone.ts'
import { folder, speak, testModel } from './speech-model/index.ts'

const first = 'viśvaṃ viṣṇurvaṣaṭkāro bhūtabhavyabhavatprabhuḥ'
const PAGE = './#/practise/vsn-names-1/check'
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
test.beforeEach(async ({ page }) => {
  asked = []
  await page.addInitScript((model) => {
    globalThis.speechTestModel = model
  }, testModel(`http://localhost:${(host.address() as AddressInfo).port}/`))
})

const chantButton = (page: Page) => page.getByRole('button', { name: /^Chant (this line|it again)$/ })
const verdicts = (page: Page) => page.locator('[data-verdict]').evaluateAll((all) => all.map((one) => one.getAttribute('data-verdict')))

async function say(page: Page, roman: string) {
  await chant(page, speak([...toDevanagari(roman).replaceAll(' ', '')]))
  await chantButton(page).click()
  await page.getByRole('button', { name: 'Stop and check' }).click()
  await expect(chantButton(page)).toBeEnabled()
}

test('is offered in Practise, and downloads nothing until asked', async ({ page }) => {
  await page.goto('./#/practise')
  await page.getByRole('link', { name: 'Check my chanting' }).click()
  await expect(page.getByRole('heading', { name: 'Check my chanting' })).toBeVisible()
  await expect(page.getByText('Your voice stays on this device')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download' })).toBeVisible()
  expect(asked).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('shows what to look at, and is content once it is right', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The pretend microphone needs Chromium.')
  await pretendMicrophone(page)
  const sent: string[] = []
  page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()))
  await page.goto(PAGE)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.getByRole('button', { name: 'Download' }).click()
  // The page opens itself again for several cores, and goes on without another tap.
  await expect(chantButton(page)).toBeEnabled({ timeout: 20_000 })
  expect(await page.evaluate(() => crossOriginIsolated)).toBe(true)

  await say(page, first.replace('kāro', 'karo'))
  await expect(page.getByRole('status').filter({ hasText: '1 syllable to look at.' })).toBeVisible()
  const fix = page.getByRole('list', { name: 'Syllables to look at' }).getByRole('listitem')
  await expect(fix).toHaveCount(1)
  await expect(fix).toContainText('It sounded like ka. Hold the vowel longer, for two beats.')
  await expect(fix).toContainText('in viṣṇurvaṣaṭkāro')
  await expect(page.getByLabel('Your chanting')).toBeVisible()
  // Said once, before the first result.
  await expect(page.getByText('Your voice stays on this device')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

  await say(page, first)
  await expect(page.getByText('Well chanted. Nothing to fix was heard.')).toBeVisible()
  expect(await verdicts(page)).toEqual(Array(16).fill('good'))
  await expect(fix).toHaveCount(0)

  await say(page, 'namo gaṇeśāya namo gaṇeśāya')
  await expect(page.getByText('That did not sound like this line')).toBeVisible()
  await expect(page.locator('[data-verdict]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Next line' }).click()
  await expect(page.getByText('Line 2 of 2')).toBeVisible()
  await page.getByRole('link', { name: /^Next: Verse 2/ }).click()
  await expect(page).toHaveURL(/vsn-names-2\/check/)
  await expect(chantButton(page)).toBeEnabled()

  // It starts by itself the next time, also without a connection.
  await page.context().setOffline(true)
  await page.reload()
  await expect(chantButton(page)).toBeEnabled({ timeout: 20_000 })
  await page.context().setOffline(false)
  expect(sent).toEqual([])
  expect(await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name))).not.toContain('shloka-path-speech')

  await page.goto('./#/settings/sound')
  await page.getByRole('button', { name: 'Remove the download' }).click()
  await expect(page.getByText('The download is removed.')).toBeVisible()
  expect(await page.evaluate(async () => (await caches.keys()).filter((name) => name.includes('speech')))).toEqual([])
})

test('a device that cannot listen keeps Practise as it was', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { value: 2 }))
  for (const place of ['practise', 'practise/vsn-names-1']) {
    await page.goto(`./#/${place}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Check my chanting' })).toHaveCount(0)
  }
  await page.goto(PAGE)
  await expect(page.getByRole('button', { name: 'I have heard it' })).toBeVisible()
})

test('a page that the device closed says why, and lets the reader try again or go on', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page.getByRole('button', { name: 'Download' })).toBeVisible()
  // The mark that is left when the device closes the page while the model starts.
  await page.evaluate(() => localStorage.setItem('shloka-path-speech-starting', '1'))
  await page.reload()
  await expect(page.getByText('You can practise without it as before')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0)
  expect(asked).toEqual([])
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(chantButton(page)).toBeEnabled({ timeout: 20_000 })
  await page.getByRole('link', { name: 'Verse 1', exact: true }).click()
  await expect(page.getByRole('button', { name: 'I have heard it' })).toBeVisible()
})

test('a download that fails says so, and can be tried again', async ({ page }) => {
  await page.addInitScript(() => (globalThis.speechTestModel!.baseUrl = 'http://localhost:9/'))
  await page.goto(PAGE)
  await page.getByRole('button', { name: 'Download' }).click()
  await expect(page.getByRole('alert')).toContainText('could not be downloaded', { timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'Download' })).toBeEnabled()
})

test('a blocked microphone says what to do', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium refuses at once, others ask.')
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('no', 'NotAllowedError')
    }
  })
  await page.goto(PAGE)
  await page.getByRole('button', { name: 'Download' }).click()
  await chantButton(page).click({ timeout: 20_000 })
  await expect(page.getByText('The microphone is blocked.')).toBeVisible()
  await expect(chantButton(page)).toBeEnabled()
})
