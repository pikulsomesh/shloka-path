import { expect, test } from '@playwright/test'

test('the Devi Mahatmyam opens at a verse and says what is missing', async ({ page }) => {
  await page.goto('#/book/devi-mahatmyam/1/11/9')
  await expect(page.locator('.block', { hasText: 'Verse 9' }).first()).toBeInViewport()
  await expect(page.locator('.block', { hasText: 'Verse 9' }).first()).toContainText('sarva-maṅgala-māṅgalye')
  await expect(page.locator('.block', { hasText: 'Verse 9' }).first()).toContainText('You who are the good in all that is good')
  await page.goto('#/book/devi-mahatmyam/1/9')
  await expect(page.getByText('Verse 10 is missing.', { exact: false })).toBeVisible()
  await expect(page.getByText('76 of the 76 lines here have word breaks.', { exact: false })).toBeVisible()
})
