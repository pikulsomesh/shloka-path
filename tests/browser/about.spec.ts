import { expect } from '@playwright/test'
import { test } from './scroll'
import AxeBuilder from '@axe-core/playwright'

test('Read leads to the story behind a text, and its sources lead back to the verses', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  await page.getByRole('link', { name: 'The story behind this text' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'The story behind this text' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What the text says' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What came later' })).toBeVisible()
  await expect(page.getByText('No person has checked it yet.')).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('link', { name: 'verses 4 and 5 of the closing' }).click()
  await expect(page.locator('#vsn-closing-4')).toBeInViewport()
})

test('the page fits a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('./#/about/lsn')
  await expect(page.getByRole('heading', { name: 'How it is recited' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('an unknown text gets a way back', async ({ page }) => {
  await page.goto('./#/about/nothing')
  await expect(page.getByRole('link', { name: 'Go to Read' })).toBeVisible()
})

test('a long book leads to its story, and back to its chapters', async ({ page }) => {
  await page.goto('./#/book/padma-purana')
  await page.getByRole('link', { name: 'The story behind this text' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'The story behind this text' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Who tells it to whom' })).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('link', { name: 'Read the text' }).click()
  await expect(page).toHaveURL(/#\/book\/padma-purana$/)
  await page.goBack()
  await page.locator('a[href="#/book/padma-purana/1/1/2"]').click()
  await expect(page.getByText('lomaharṣaṇa').first()).toBeVisible()
})
