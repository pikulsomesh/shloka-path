import { expect, test as pages } from '@playwright/test'
import { test } from './scroll'

test('a long book opens from its list, turns pages and remembers the place', async ({ page }) => {
  await page.goto('#/book/padma-purana')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Padma Purāṇa')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sṛṣṭi Khaṇḍa 1')
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Chapter 2' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sṛṣṭi Khaṇḍa 2')
  await page.goto('#/book/padma-purana')
  await expect(page.getByRole('link', { name: /^Continue: .* 2$/ })).toBeVisible()
})

test('an address opens a verse of a chapter', async ({ page }) => {
  await page.goto('#/book/padma-purana/6/40/43')
  await expect(page.getByText('rājyaṃ', { exact: false }).first()).toBeAttached()
  await expect(page.locator('.block', { hasText: 'Verse 43' })).toBeInViewport()
  await expect(page.getByRole('link', { name: /with word breaks and meanings/ })).toHaveAttribute('href', '#/read/padma-purana-6-40-1')
})

test('a chapter that is not there says so', async ({ page }) => {
  await page.goto('#/book/padma-purana/6/9999')
  await expect(page.getByText('This chapter is not in the book.')).toBeVisible()
})

test('the Gīta Govinda opens by canto, with its songs named and the hymn on its own', async ({ page }) => {
  await page.goto('#/book/gita-govinda')
  await expect(page.getByText('Every verse has a meaning in English.')).toBeVisible()
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Canto 1')
  await expect(page.getByRole('heading', { name: 'Song 1', exact: true })).toHaveCount(1)
  await page.getByRole('link', { name: 'Read the Daśāvatāra hymn with word breaks and meanings' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Daśāvatāra')
})

test('the long books stand in the Library, and a part can be kept for reading without a connection', async ({ page }) => {
  await page.goto('#/library')
  await page.getByRole('list', { name: 'Books' }).getByRole('link', { name: 'Padma Purāṇa', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Padma Purāṇa')
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await page.locator('summary', { hasText: 'Brahma Khaṇḍa' }).click()
  await page.getByRole('button', { name: 'Save this part' }).first().click()
  await expect(page.getByText('This part is saved on this device.')).toBeVisible()
  await page.context().setOffline(true)
  await page.goto('#/book/padma-purana/4/20')
  await expect(page.locator('.block').first()).toBeVisible()
  await page.context().setOffline(false)
})

pages('a chapter can be read page by page, and goes on to the next one', async ({ page }) => {
  await page.goto('#/book/padma-purana/6/40/48')
  const place = page.locator('.where [role=status]')
  await expect(place).toHaveText('Uttara Khaṇḍa 40 · Verse 48 of 49')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(place).toHaveText('Uttara Khaṇḍa 40 · Verse 49 of 49')
  await expect(page).toHaveURL(/padma-purana\/6\/40\/49$/)
  await page.getByRole('button', { name: 'Next' }).click() // the closing line
  await page.getByRole('link', { name: 'Next chapter' }).click()
  await expect(place).toHaveText(/^Uttara Khaṇḍa 41 · Verse 1 of /)
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page.getByRole('link', { name: /^Continue: Uttara Khaṇḍa 41/ })).toBeVisible()
})

test('a book names its language and marks the verses in another one', async ({ page }) => {
  await page.goto('#/book/ramcharitmanas/bala/1-10')
  await expect(page.getByText('This is in Awadhi, except the verses marked “in Sanskrit”.')).toBeVisible()
  await expect(page.getByText('Shloka, in Sanskrit').first()).toBeVisible()
  await page.goto('#/book/hanuman-chalisa')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByText('This is in Awadhi.', { exact: true })).toBeVisible()
})

test('a book whose chapters have names turns pages and remembers the place', async ({ page }) => {
  await page.goto('#/book/ramcharitmanas')
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bāl Kāṇḍ, Dohas 1 to 10')
  await page.getByRole('navigation', { name: 'Chapters' }).getByRole('link', { name: 'Dohas 11 to 20' }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bāl Kāṇḍ, Dohas 11 to 20')
  await page.goto('#/book/ramcharitmanas')
  await expect(page.getByRole('link', { name: 'Continue: Bāl Kāṇḍ, Dohas 11 to 20' })).toBeVisible()
})

test('the Sundara Kāṇḍa shows word breaks and meanings, marked as unreviewed', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ view: 'meaning', pages: 'scroll' })))
  await page.goto('#/book/ramayana/5/68/1')
  await expect(page.getByText(/of the \d+ lines here have word breaks/)).toBeVisible()
  const verse = page.locator('#block-0')
  await expect(verse.locator('.meaning')).toContainText('Then, tiger among men')
  await expect(verse.locator('.meaning').getByRole('link', { name: 'Unreviewed' })).toHaveAttribute('href', '#/help/unreviewed')
  await expect(page.locator('.words').first()).toContainText(' · ')
})

test('the Mahābhārata lists its chapters under the smaller books, and leads to the Gītā and the thousand names', async ({ page }) => {
  await page.goto('#/book/mahabharata')
  await expect(page.locator('summary')).toHaveCount(18)
  await page.locator('summary', { hasText: 'Bhīṣma Parva' }).click()
  await expect(page.getByRole('heading', { name: 'Bhagavadgītā', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /Bhagavad Gītā 12/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bhīṣma Parva 36')
  await page.getByRole('link', { name: 'Read this chapter with word breaks and meanings' }).click()
  await expect(page).toHaveURL(/#\/read\/gita-12-1$/)
  await page.goto('#/book/mahabharata/3/314/47')
  const question = page.locator('.meaning', { hasText: 'What makes the sun rise?' })
  await expect(question).toBeVisible()
  await expect(question.locator('xpath=ancestor::*[starts-with(@id, "block-")]').getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await page.goto('#/book/mahabharata/13/254')
  await page.getByRole('link', { name: 'Read the thousand names with word breaks and meanings' }).click()
  await expect(page).toHaveURL(/#\/read\/vsn-names-1$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Viṣṇu')
})

test('a chapter with English meanings shows them under its verses, marked as unreviewed', async ({ page }) => {
  await page.goto('#/book/padma-purana/6/41')
  await expect(page.locator('#block-0 .meaning')).toContainText('you have told me of the holy Saphalā Ekādaśī')
  await expect(page.locator('#block-0').getByRole('link', { name: 'Unreviewed' })).toBeVisible()
})

pages('a full screen of a long book fits the screen and then stays as it is', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1000 })
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ pages: 'fit' })))
  for (const address of ['gita-govinda/canto/1', 'devi-mahatmyam/1/7']) {
    await page.goto(`#/book/${address}`)
    await expect(page.locator('.page .block').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (let i = 0; i < 40; i++) {
      // Let the page settle, and then watch whether it is drawn again.
      await page.waitForTimeout(150)
      const drawn = await page.locator('.page').evaluate((node) => new Promise<number>((done) => {
        let changes = 0
        const watch = new MutationObserver((all) => (changes += all.length))
        watch.observe(node, { childList: true, subtree: true })
        setTimeout(() => { watch.disconnect(); done(changes) }, 200)
      }))
      const where = `${address}, page ${i + 1}`
      expect(drawn, where).toBe(0)
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), where).toBeLessThanOrEqual(1)
      const next = page.getByRole('button', { name: 'Next', exact: true })
      if (!(await next.isVisible())) break
      await next.click()
    }
  }
})
