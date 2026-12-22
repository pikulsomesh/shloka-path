import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { noteTaps, printTaps } from './taps'

test.beforeEach(({ page }) => noteTaps(page))
test.afterEach(({ page }, info) => printTaps(page, info))

const rate = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

/** Goes through all four steps of the open lesson. */
async function finishVerse(page: Page, hardWord?: string) {
  await page.getByRole('button', { name: 'I have heard it' }).click()
  await expect(page.getByRole('button', { name: /In pieces/ })).toHaveAttribute('aria-current', 'step')
  if (hardWord) {
    await rate(page, 'Shaky')
    await page.getByRole('button', { name: hardWord, exact: true }).click()
    await page.getByRole('button', { name: 'Save and go on' }).click()
  } else await rate(page, 'Easy')
  await expect(page.getByRole('button', { name: /Whole lines/ })).toHaveAttribute('aria-current', 'step')
  await rate(page, 'Easy')
  await expect(page.getByRole('button', { name: /From memory/ })).toHaveAttribute('aria-current', 'step')
  await page.getByRole('button', { name: 'Hide some words' }).click()
  while (await page.getByRole('button', { name: 'Hide more words' }).isVisible()) {
    await page.getByRole('button', { name: 'Hide more words' }).click()
  }
  await expect(page.getByText('Every word is hidden.')).toBeVisible()
  await page.getByRole('button', { name: 'I have said it' }).click()
  await rate(page, 'Easy')
  await expect(page.getByText('You have finished this verse.')).toBeVisible()
}

const noSideways = (page: Page) =>
  expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

test('a verse is learned in four steps, and Today carries on from there', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Not now' }).click()
  await page.getByRole('main').getByRole('link', { name: /^Practise/ }).click()
  await page.getByRole('link', { name: 'Start learning: Verse 1' }).click()
  await expect(page.getByRole('heading', { name: 'Verse 1', exact: true })).toBeVisible()
  await noSideways(page)
  await finishVerse(page)
  await page.getByRole('link', { name: 'All levels' }).click()
  await page.getByRole('link', { name: 'Continue: Verse 2' }).click()
  await expect(page.getByRole('heading', { name: 'Verse 2', exact: true })).toBeVisible()

  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Continue: Verse 2' })).toBeVisible()
  await expect(page.getByTestId('streak')).toContainText('1 day of practice')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Continue: Verse 2' })).toBeVisible()
})

test('a missed step is repeated before the next one', async ({ page }) => {
  await page.goto('./#/practise/vsn-names-1')
  await page.getByRole('button', { name: 'I have heard it' }).click()
  await rate(page, 'Missed')
  await page.getByRole('button', { name: 'Go on without choosing' }).click()
  await expect(page.getByText('Try this step once more')).toBeVisible()
  await expect(page.getByRole('button', { name: /In pieces/ })).toHaveAttribute('aria-current', 'step')
})

test('a level can be finished', async ({ page }) => {
  await page.goto('./#/practise/vsn-names-1')
  for (let verse = 1; verse <= 10; verse++) {
    await expect(page.getByRole('heading', { name: `Verse ${verse}`, exact: true })).toBeVisible()
    await finishVerse(page)
    if (verse < 10) await page.getByRole('link', { name: /^Next: / }).click()
  }
  await page.getByRole('link', { name: 'All levels' }).click()
  await expect(page.getByRole('region', { name: 'Viṣṇu Sahasranāma' }).locator('summary', { hasText: 'Level 1:' })).toContainText('Finished')
  // Another list of names has a Level 1 of its own, and it is untouched.
  await page.getByRole('main').getByRole('link', { name: 'Practise' }).click()
  await expect(page.getByRole('list', { name: 'Used last' }).getByRole('listitem').first()).toContainText(/Viṣṇu Sahasranāma\s*10 of \d+ done/)
  await page.getByRole('link', { name: /^Choose from all/ }).click()
  await page.getByRole('link', { name: 'Lalitā Sahasranāma', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Lalitā Sahasranāma' }).locator('summary', { hasText: 'Level 1:' })).toContainText('0 of 10 done')
  await noSideways(page)
})

test('difficult words come back the next day, then three days later', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-21T09:00:00') })
  await page.goto('./#/practise/vsn-names-1')
  await finishVerse(page, 'viṣṇurvaṣaṭkāro')
  await page.goto('./#/practise/review')
  await expect(page.getByText('No words are due today.')).toBeVisible()

  // The app notices the new day without being reopened.
  await page.clock.setFixedTime(new Date('2026-12-22T09:00:00'))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByTestId('review-word')).toHaveText('viṣṇur-vaṣaṭ-kāro')
  await expect(page.locator('main strong')).toHaveText('viṣṇurvaṣaṭkāro')
  await noSideways(page)
  await rate(page, 'Easy')
  await expect(page.getByText('That is every word due today.')).toBeVisible()

  for (const [day, due] of [['24', false], ['25', true]] as const) {
    await page.clock.setFixedTime(new Date(`2026-12-${day}T09:00:00`))
    await page.goto('./#/today')
    await page.reload()
    await expect(page.getByTestId('streak')).toContainText('2 days of practice')
    await expect(page.getByRole('link', { name: 'Review 1 word' })).toHaveCount(due ? 1 : 0)
  }
})

test('progress and settings survive export, deletion and import', async ({ page }, info) => {
  await page.goto('./#/practise/vsn-names-1')
  await finishVerse(page)
  await page.getByRole('navigation', { name: 'About this app' }).getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Dark' }).check()
  await page.getByRole('link', { name: 'Your data' }).click()

  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export my progress' }).click()
  const download = await waiting
  expect(download.suggestedFilename()).toMatch(/^shloka-path-progress-\d{4}-\d{2}-\d{2}\.json$/)
  const file = info.outputPath('progress.json')
  await download.saveAs(file)
  const saved = JSON.parse(readFileSync(file, 'utf8'))
  expect(saved.events).toHaveLength(4)
  expect(saved.settings.theme.value).toBe('dark')

  await page.evaluate(() => {
    localStorage.setItem('shloka-path-ekadashi-place', 'x')
    localStorage.setItem('shloka-path-review', 'kept')
    localStorage.setItem('shloka-path-texts', '["gita"]')
  })
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Keep my data' }).click()
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-theme')
  expect(await page.evaluate(() => ['shloka-path-ekadashi-place', 'shloka-path-review', 'shloka-path-texts'].map((key) => localStorage.getItem(key)))).toEqual([null, 'kept', null])
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  await page.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByRole('link', { name: 'Start reading: Verse 1' })).toBeVisible()

  await page.goto('./#/settings/data')
  const picker = page.getByLabel('Progress file', { exact: true })
  await picker.setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('not json') })
  await expect(page.getByText('This is not a Shloka Path progress file.')).toBeVisible()
  await picker.setInputFiles(file)
  await expect(page.getByText('4 new entries were added')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await picker.setInputFiles(file)
  await expect(page.getByText('was already here')).toBeVisible()
  await page.reload()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('link', { name: 'Continue: Verse 2' })).toBeVisible()
})

test('a choice made just before the app closes is kept', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('radio', { name: 'Light', exact: true }).check()
  const saved = () => page.evaluate(() => new Promise((done) => {
    const request = indexedDB.open('shloka-path')
    request.onsuccess = () => {
      const all = request.result.transaction('settings').objectStore('settings').getAll()
      all.onsuccess = () => { request.result.close(); done(JSON.stringify(all.result)) }
    }
  }))
  await expect.poll(saved).toContain('"light"')
  // The page's own copy is saved at once. Here the app closed before the saved progress had it too.
  await page.evaluate(() => localStorage.setItem('shloka-path-settings', '{"theme":"dark"}'))
  await page.reload()
  await expect.poll(saved).toContain('"dark"')
  await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toBeChecked()
})

test('a second tab keeps up', async ({ page, context }) => {
  await page.goto('./')
  const other = await context.newPage()
  await other.goto('./#/practise/vsn-names-1')
  await finishVerse(other)
  await expect(page.getByRole('link', { name: 'Continue: Verse 2' })).toBeVisible()
})

test('says so when the browser will not save, and still works', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Refused', 'SecurityError') }
  })
  await page.goto('./')
  await expect(page.getByText('your progress will be lost when you close it')).toBeVisible()
  await page.getByRole('button', { name: 'Not now' }).click()
  await page.getByRole('main').getByRole('link', { name: /^Practise/ }).click()
  await page.getByRole('link', { name: 'Start learning: Verse 1' }).click()
  await finishVerse(page)
})

test('a choice this version did not know before an update is taken from the other device', async ({ page }) => {
  await page.goto('./#/settings')
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-settings')!) as Record<string, string>)
  await expect.poll(async () => (await kept()).depth).toBe('full')
  await page.evaluate(async () => {
    // As an earlier version leaves it, after sync brought a choice that it could not use.
    const { depth: _, ...older } = JSON.parse(localStorage.getItem('shloka-path-settings')!)
    localStorage.setItem('shloka-path-settings', JSON.stringify({ ...older, theme: 'dark' }))
    await new Promise<void>((done) => {
      indexedDB.open('shloka-path').onsuccess = ({ target }) => {
        const transaction = (target as IDBOpenDBRequest).result.transaction('settings', 'readwrite')
        transaction.objectStore('settings').put({ value: 'simple', at: Date.now() }, 'depth')
        transaction.objectStore('settings').put({ value: 'light', at: Date.now() - 1000 }, 'theme')
        transaction.oncomplete = () => done()
      }
    })
  })
  await page.reload()
  await expect.poll(async () => (await kept()).depth).toBe('simple')
  // One that was made here just before the page closed still counts.
  expect((await kept()).theme).toBe('dark')
})
