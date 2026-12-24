import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { expectPlace } from './place'

test('the Sundara Kanda opens on its own, and remembers its own place', async ({ page }) => {
  await page.goto('#/book/ramayana/5')
  await expect(page.getByRole('heading', { level: 1, name: 'Sundara Kāṇḍa' })).toBeVisible()
  await expect(page.getByText('Yuddha Kāṇḍa')).toHaveCount(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('link', { name: 'Start reading' }).click()
  await expectPlace(page, 'Sundara Kāṇḍa 1 · Verse ')
  await expect(page.locator('#block-0')).toContainText('tato')

  await page.goto('#/book/ramayana/1/3')
  await expectPlace(page, 'Bāla Kāṇḍa 3 · Verse ')
  await expect(page.locator('#block-0')).toBeVisible()
  await page.goto('#/book/ramayana/5')
  await expect(page.getByRole('link', { name: /^Continue: Sundara Kāṇḍa 1/ })).toBeVisible()
  await page.goto('#/book/ramayana')
  await expect(page.getByRole('link', { name: /^Continue: Bāla Kāṇḍa 3/ })).toBeVisible()
})
