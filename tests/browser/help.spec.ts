import { expect } from '@playwright/test'
import { test } from './scroll'

test('a new learner starts reading in one tap and is not asked again', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Start with verse 1' }).click()
  await expect(page.locator('#vsn-names-1')).toBeInViewport()
  await page.goto('./#/today')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Not now' })).toBeHidden()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Not now' })).toBeHidden()
})

test('the welcome can be put away, and help is at the foot of every page', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByRole('button', { name: 'Not now' })).toBeHidden()
  await page.getByRole('navigation', { name: 'About this app' }).getByRole('link', { name: 'Help' }).click()
  await expect(page.getByRole('heading', { name: 'Help', level: 1 })).toBeVisible()
})

test('links open the right part of the help page', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'How to read the marks' }).click()
  await expect(page.getByRole('heading', { name: 'Reading the marks' })).toBeInViewport()
  for (const name of ['Where the words come from', 'Saying the letters', 'Installing the app']) {
    await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { name })).toBeInViewport()
  }
  await page.goto('./#/today')
  await page.goto('./#/help/sources')
  await expect(page.getByRole('heading', { name: 'Where the words come from' })).toBeInViewport()
})

test('the help page fits the screen and follows the script setting', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Script', { exact: true }).selectOption('devanagari')
  await page.goto('./#/help')
  await expect(page.locator('#help-marks')).toContainText('विष्णुर्-वषट्-कारो')
  await expect(page.locator('#help-letters')).toContainText('केशवः')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('a first visit has one way to start, and reading follows once the welcome is closed', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Start with verse 1' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Start reading/ })).toBeHidden()
  await page.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByRole('link', { name: /^Start reading/ })).toBeVisible()
})
