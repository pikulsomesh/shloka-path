import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { serveVoice } from './voice-model/index.ts'

let host: Awaited<ReturnType<typeof serveVoice>>
test.beforeEach(async () => void (host = await serveVoice()))
test.afterEach(() => host.close())

const { clips } = JSON.parse(readFileSync(new URL('../../content/audio/clips.json', import.meta.url), 'utf8')) as { clips: { verse: string }[] }
/** A verse of two lines that has no recorded chanting. More is recorded all the time, so it is looked up. */
const recorded = new Set(clips.map(({ verse }) => verse))
const texts = new URL('../../content/texts/', import.meta.url)
const VERSE = readdirSync(texts).flatMap((text) => {
  if (!existsSync(new URL(`${text}/text.json`, texts))) return []
  return readdirSync(new URL(`${text}/`, texts)).filter((name) => /^\d.*\.json$/.test(name)).flatMap((name) => {
    const { verses = [] } = JSON.parse(readFileSync(new URL(`${text}/${name}`, texts), 'utf8')) as { verses?: { id: string; lines: unknown[] }[] }
    return verses.filter(({ id, lines }) => lines.length === 2 && !recorded.has(id)).map(({ id }) => id)
  })
})[0]!

async function open(page: Page, address: string) {
  await page.addInitScript((voice) => (globalThis.voiceTest = voice), host.voice)
  await page.goto(address)
}
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Computer voice' })
const made = (page: Page) => page.evaluate(async () => (await (await caches.open('shloka-path-made')).keys()).length)

async function download(page: Page) {
  await dialog(page).getByRole('button', { name: 'Download the voice' }).click()
  await expect(dialog(page).getByText('The voice is ready.')).toBeVisible({ timeout: 20_000 })
}

test('asks only after a tap, and remembers "Not now"', async ({ page }) => {
  await open(page, `./#/verse/${VERSE}`)
  const ask = page.getByRole('button', { name: 'Chant this verse' })
  await expect(ask).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  await ask.click()
  await expect(dialog(page)).toContainText('This device can make it with a computer voice.')
  await dialog(page).getByRole('button', { name: 'Not now' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await ask.click()
  await expect(dialog(page)).toContainText('You can turn on the computer voice in Settings.')
  expect(host.asked).toEqual([])
  await dialog(page).getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Computer voice on this device' })).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
})

test('downloads once, makes a verse, and makes it only once', async ({ page }) => {
  await open(page, `./#/verse/${VERSE}`)
  await page.getByRole('button', { name: 'Chant this verse' }).click()
  await download(page)
  expect(host.asked.filter((name) => name === 'painter.onnx')).toHaveLength(1)
  await dialog(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('main').getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(page.getByText('A computer voice on this device makes this chanting.')).toBeVisible()
  await expect.poll(() => made(page)).toBe(2)

  // From here on nothing is asked of the host, and the verse is ready at once.
  const before = host.asked.length
  await page.reload()
  await page.getByRole('main').getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('main').getByRole('button', { name: 'Pause' })).toBeVisible()
  expect(host.asked.length).toBe(before)
  expect(await made(page)).toBe(2)
})

test('can be stopped, and says when the connection fails', async ({ page }) => {
  const letGo = host.shut()
  await open(page, './#/settings')
  const panel = page.getByRole('region', { name: 'Computer voice on this device' })
  await panel.getByRole('button', { name: 'Download the voice' }).click()
  await dialog(page).or(panel).getByRole('button', { name: 'Cancel' }).first().click({ timeout: 20_000 })
  letGo()
  await expect(panel.getByRole('button', { name: 'Cancel' })).toHaveCount(0)
  await page.goto('./#/settings')
  host.fail(true)
  await page.evaluate(async () => { for (const name of await caches.keys()) if (name.startsWith('shloka-path-voice-')) await caches.delete(name) })
  await page.reload()
  await panel.getByRole('button', { name: 'Download the voice' }).click()
  await expect(page.getByText('The voice could not be downloaded.').first()).toBeVisible({ timeout: 20_000 })
})

test('can be removed in Settings with everything it made', async ({ page }) => {
  await open(page, `./#/verse/${VERSE}`)
  await page.getByRole('button', { name: 'Chant this verse' }).click()
  await download(page)
  await dialog(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(() => made(page)).toBe(2)
  await page.goto(`${page.url().split('#')[0]}#/settings`)
  const panel = page.getByRole('region', { name: 'Computer voice on this device' })
  await expect(panel).toContainText('On.')
  await panel.getByRole('button', { name: 'Remove the voice' }).click()
  await panel.getByRole('button', { name: 'Delete it' }).click()
  await expect(panel.getByRole('button', { name: 'Download the voice' })).toBeVisible()
  expect(await page.evaluate(async () => (await caches.keys()).filter((name) => /-(voice-|made)/.test(name)))).toEqual([])
})

test('pro mode tells how a sound was made', async ({ page }) => {
  await open(page, `./#/verse/${VERSE}`)
  await page.getByRole('button', { name: 'Chant this verse' }).click()
  await download(page)
  await dialog(page).getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('About this sound')).toHaveCount(0)
  await page.goto(`${page.url().split('#')[0]}#/settings`)
  await page.getByLabel('Show how each sound was made').check()
  await page.goto(`${page.url().split('#')[0]}#/verse/${VERSE}`)
  await page.getByText('About this sound').click()
  await expect(page.getByText('reduced to about a sixth of its size')).toBeVisible()
  await expect(page.getByText('Lines made on this device')).toBeVisible()
})

test('a long book is chanted from the verse that was tapped, and the page turns with it', async ({ page }) => {
  await open(page, './#/book/padma-purana/3/29/2')
  await page.getByRole('button', { name: 'Play Verse 2', exact: true }).click()
  await download(page)
  await dialog(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Pause Verse 2', exact: true })).toBeVisible()
  await expect(page.getByText('A computer voice on this device makes this chanting.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pause Verse 3', exact: true })).toBeVisible({ timeout: 25_000 })
  await page.getByRole('button', { name: 'Pause Verse 3', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play Verse 3', exact: true })).toBeVisible()
})

test('a book in Odia has no computer voice', async ({ page }) => {
  await open(page, './#/book/lakshmi-purana/1/1')
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Play/ })).toHaveCount(0)
})

test('a pasted verse can be chanted', async ({ page }) => {
  await open(page, './#/my-verses')
  await page.getByLabel('Paste a verse in Devanagari or Roman letters').fill('तत्र स्नात्वा नरो राजन्न दुर्गतिमवाप्नुयात् ।\nततो गच्छेत राजेन्द्र कालिन्दीतीर्थमुत्तमम् ॥')
  await page.getByRole('button', { name: 'Show the verse' }).click()
  await page.getByRole('button', { name: /^Play/ }).click()
  await download(page)
  await dialog(page).getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: /^Pause/ }).first()).toBeVisible()
  await expect.poll(() => made(page)).toBe(2)
})

test('the Library says which books this device can chant, and leaves out the Vedic ones', async ({ page }) => {
  await open(page, './#/library/sound=made')
  const books = page.getByRole('list', { name: 'Books', exact: true })
  await expect(books.getByRole('heading', { name: 'Padma Purāṇa', exact: true })).toBeVisible()
  await expect(books).toContainText('Can be made on this device')
  await expect(books.getByRole('heading', { name: /Sūkta|Rudram|Upaniṣad|Lakṣmī Purāṇa|Hanumān Chālīsā/ })).toHaveCount(0)
  await page.goto('./#/book/purusha-suktam')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.locator('.block').first()).toBeVisible()
  await expect(page.getByRole('button', { name: /^Play/ })).toHaveCount(0)
})

test('the question goes away with the page it was asked on', async ({ page }) => {
  await open(page, './#/today')
  await page.goto(`./#/verse/${VERSE}`)
  await page.getByRole('button', { name: 'Chant this verse' }).click()
  await expect(dialog(page)).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/#\/today$/)
  await expect(dialog(page)).toHaveCount(0)
  // Leaving is no answer, so it asks again.
  await page.goForward()
  await page.getByRole('button', { name: 'Chant this verse' }).click()
  await expect(dialog(page).getByRole('button', { name: 'Download the voice' })).toBeVisible()
})
