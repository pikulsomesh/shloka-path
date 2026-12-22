import { expect } from '@playwright/test'
import { test } from './scroll'

test('a name leads to its story, which names its source', async ({ page }) => {
  await page.goto('./#/name/367')
  await page.getByRole('link', { name: 'Tied with a rope' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tied with a rope' })).toBeVisible()
  const main = page.getByRole('main')
  await expect(main).toContainText('Viṣṇu Purāṇa. Book 5, chapter 6. The English translation used: H. H. Wilson’s translation, 1840.')
  await expect(main.getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await main.getByRole('link', { name: 'dāmodaraḥ' }).click()
  await expect(page).toHaveURL(/#\/name\/367$/)
})

test('the names by theme lead to the list of stories, and one story to the next', async ({ page }) => {
  await page.goto('./#/names')
  await page.getByRole('link', { name: 'Stories behind the names' }).click()
  await page.getByRole('link', { name: 'The small fish that grew' }).click()
  await page.getByRole('link', { name: 'Next story' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'The mountain in the milk' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.goto('./#/stories/no-such-story')
  await expect(page.getByText('There is no story at this address.')).toBeVisible()
})

test('a verse can be explained in short, in full or simply, and the choice is remembered', async ({ page }) => {
  await page.goto('./#/read/vsn-names-3')
  const verse = page.locator('#vsn-names-3')
  await verse.getByText('Meaning and explanation').click()
  await expect(verse).toContainText('He took the form of the man-lion.')
  await verse.getByRole('radio', { name: 'Simple' }).check()
  await expect(verse).toContainText('Once he came as half man, half lion.')
  await expect(verse).not.toContainText('He took the form of the man-lion.')
  await page.reload()
  await verse.getByText('Meaning and explanation').click()
  await expect(verse.getByRole('radio', { name: 'Simple' })).toBeChecked()
  await verse.getByRole('radio', { name: 'Short' }).check()
  await expect(verse).toContainText('He took the form of the man-lion.')
  await page.goto('./#/name/1')
  await expect(page.getByRole('main')).toContainText('The universe')
  await expect(page.getByRole('main')).not.toContainText('Written by Claude')
})

test('a story follows the chosen language', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language').selectOption('ta')
  await page.goto('./#/stories')
  await expect(page.locator('main li strong [lang=ta]')).toHaveCount(45)
  await page.goto('./#/stories/fish')
  await expect(page.locator('h1 [lang=ta]')).toBeVisible()
  await expect(page.locator('article > p > [lang=en]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Unreviewed translation' })).toBeVisible()
})
