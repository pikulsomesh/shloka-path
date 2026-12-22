import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

/** The full row of buttons is on the verse's own page. */
const verse = (page: Page) => page.getByRole('main')

/** Stands in for the device's own share sheet, and notes what it was given. */
const withShareSheet = (page: Page) =>
  page.addInitScript(() => {
    const given: { text?: string; files?: { name: string; type: string; size: number }[] }[] = []
    Object.assign(window, { given })
    Object.assign(Navigator.prototype, {
      canShare: () => true,
      share: async ({ text, files }: ShareData) => { given.push({ text, files: files?.map(({ name, type, size }) => ({ name, type, size })) }) },
    })
  })
const given = (page: Page) => page.evaluate(() => (window as unknown as { given: { text?: string; files?: { name: string; type: string; size: number }[] }[] }).given)

test('a favourite and a note are kept, listed, and taken off again', async ({ page }) => {
  await page.goto('./#/verse/vsn-names-7')
  await verse(page).getByRole('button', { name: 'Favourite' }).click()
  await verse(page).getByRole('button', { name: 'Note', exact: true }).click()
  await expect(verse(page).getByLabel('Your note on this verse')).toBeFocused()
  await page.keyboard.type('Amma chants this <b>one</b>')
  await verse(page).getByRole('button', { name: 'Done' }).click()
  await expect(verse(page).getByRole('button', { name: 'Edit note' })).toBeFocused()
  await expect(verse(page)).toContainText('Amma chants this <b>one</b>')

  await page.goto('./#/read/vsn-names-7/58')
  await page.getByRole('dialog').getByRole('button', { name: 'Favourite' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()

  // A verse in the address opens its panel again, so leave it before loading the page.
  await page.goto('./#/today')
  await page.reload()
  await page.goto('./#/read')
  await page.getByRole('link', { name: /^Saved verses and notes/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saved verses and notes')
  const items = page.getByRole('main').getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.nth(0)).toContainText('name 58')
  await expect(items.nth(1)).toContainText('Amma chants this <b>one</b>')

  // A tap by mistake can be undone until the page is left.
  await items.nth(0).getByRole('button', { name: 'Favourite' }).click()
  await expect(items).toHaveCount(2)
  await page.reload()
  await expect(items).toHaveCount(1)
  await items.getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 7')
})

test('in Read each verse has one heart, and shows its note', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./#/read/vsn-names-107')
  const article = page.locator('#vsn-names-107')
  const heart = article.getByRole('button', { name: 'Favourite, Verse 107' })
  await expect(article.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0)
  await heart.click()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
  const box = (await heart.boundingBox())!
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  const label = (await article.getByRole('link', { name: 'Unreviewed', exact: true }).boundingBox())!
  expect(label.x + label.width).toBeLessThanOrEqual(box.x)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

  await article.getByRole('link', { name: 'Verse 107' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verse 107')
  await expect(verse(page).getByRole('button', { name: 'Favourite' })).toHaveAttribute('aria-pressed', 'true')
  await verse(page).getByRole('button', { name: 'Note', exact: true }).click()
  await page.keyboard.type('the last one')
  await page.goto('./#/read/vsn-names-107')
  await expect(article).toContainText('the last one')
})

test('names with the same number in two texts are kept apart', async ({ page }) => {
  await page.goto('./#/read/lsn-names-22/58')
  await page.getByRole('dialog').getByRole('button', { name: 'Favourite' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.goto('./#/name/58')
  await expect(page.getByRole('main').getByRole('button', { name: 'Favourite', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await page.goto('./#/saved')
  await expect(page.getByRole('main').getByRole('listitem')).toContainText('pañcabrahmāsanasthitā')
})

test('favourites and notes survive export, deletion and import', async ({ page }, info) => {
  await page.goto('./#/verse/vsn-names-7')
  await verse(page).getByRole('button', { name: 'Favourite' }).click()
  await verse(page).getByRole('button', { name: 'Note', exact: true }).click()
  await page.keyboard.type('dawn')
  await page.goto('./#/settings/data')
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export my progress' }).click()
  const file = info.outputPath('progress.json')
  await (await waiting).saveAs(file)
  expect(JSON.parse(readFileSync(file, 'utf8')).kept['vsn-names-7']).toMatchObject({ favourite: true, note: 'dawn' })

  await page.getByRole('button', { name: 'Delete my data' }).click()
  await expect(page.getByRole('group', { name: 'Delete my data' })).toContainText('favourites, notes')
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('shloka-path-saved'))).toBeNull()
  await page.goto('./#/saved')
  await expect(page.getByText('Nothing here yet.')).toBeVisible()

  await page.goto('./#/settings/data')
  await page.getByLabel('Progress file', { exact: true }).setInputFiles(file)
  await expect(page.getByText('1 favourite or note was added.')).toBeVisible()
  await page.goto('./#/saved')
  await expect(page.getByRole('main')).toContainText('dawn')
})

test('a verse is shared as a picture and as text, in the chosen script', async ({ page }) => {
  await withShareSheet(page)
  const sent: string[] = []
  page.on('request', (request) => { if (request.method() !== 'GET') sent.push(request.url()) })
  await page.goto('./#/verse/vsn-names-7')
  await verse(page).getByRole('button', { name: 'Note', exact: true }).click()
  await page.keyboard.type('private words')
  await verse(page).getByRole('button', { name: 'Share', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Share this verse' })
  await sheet.getByLabel('Change script').selectOption('devanagari')
  await sheet.getByRole('button', { name: 'Share text' }).click()
  await sheet.getByRole('button', { name: 'Share picture' }).click()
  await expect.poll(async () => (await given(page)).length).toBe(2)
  const [text, picture] = await given(page)
  expect(text!.text).toContain('अग्राह्यः शाश्वतः कृष्णो')
  expect(text!.text).toContain('Unreviewed: word breaks and meanings not checked by a person yet.')
  expect(text!.text).not.toContain('private words')
  expect(picture!.files).toMatchObject([{ name: 'vsn-names-7.png', type: 'image/png' }])
  expect(picture!.files![0]!.size).toBeGreaterThan(20_000)
  expect(sent).toEqual([])
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('a newly chosen script is drawn in its own typeface', async ({ page }) => {
  await withShareSheet(page)
  await page.goto('./#/verse/vsn-names-7')
  const share = verse(page).getByRole('button', { name: 'Share', exact: true })
  const picture = page.getByRole('button', { name: 'Share picture' })
  await share.click()
  await expect(picture).toBeEnabled()
  await page.getByRole('dialog').getByLabel('Change script').selectOption('telugu')
  await picture.click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await share.click()
  await picture.click()
  await expect.poll(async () => (await given(page)).length).toBe(2)
  // The second picture was opened with the script and its typeface long in place.
  const [first, second] = await given(page)
  expect(first!.files![0]!.size).toBe(second!.files![0]!.size)
})

for (const [language, name, universe] of [['hi', 'Hindi', 'यह सारा जगत'], ['or', 'Odia', 'ସମଗ୍ର ଜଗତ']] as const) {
  test(`meanings are shared in ${name} when that is the chosen language`, async ({ page }) => {
    await withShareSheet(page)
    await page.addInitScript((meanings) => localStorage.setItem('shloka-path-settings', JSON.stringify({ meanings })), language)
    await page.goto('./#/verse/vsn-names-1')
    const first = page.getByRole('main')
    await first.getByRole('button', { name: 'Share', exact: true }).click()
    const shareText = page.getByRole('button', { name: 'Share text' })
    await expect(async () => {
      await shareText.click()
      expect((await given(page)).at(-1)!.text).toContain(`viśvam: ${universe}`)
    }).toPass()
    expect((await given(page)).at(-1)!.text).toContain(`${name} translation by Claude (AI), unreviewed`)
  })
}

test('without a share sheet, the picture is saved as a file', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'share', { value: undefined }))
  await page.goto('./#/read/vsn-names-7/58')
  await page.getByRole('dialog').getByRole('button', { name: 'Share', exact: true }).click()
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save picture' }).click()
  expect((await waiting).suggestedFilename()).toBe('name-58.png')
})

for (const theme of ['light', 'dark']) test(`the share sheet can be used by everyone, in ${theme} colours`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript((theme) => localStorage.setItem('shloka-path-settings', JSON.stringify({ size: 'huge', theme })), theme)
  await page.goto('./#/verse/vsn-names-7')
  await verse(page).getByRole('button', { name: 'Share', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Share this verse' })
  await expect(sheet.getByRole('img')).toBeVisible()
  await sheet.getByRole('radio', { name: 'Left out' }).check()
  expect(await sheet.evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBeLessThanOrEqual(0)
  const { violations } = await new AxeBuilder({ page }).include('dialog[open]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
})
