import { expect, test } from '@playwright/test'

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const tablet = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'

test.describe('on an iPhone', () => {
  test.use({ userAgent: iphone })
  test('Settings knows the phone, warns about Safari and opens its guide', async ({ page }) => {
    await page.goto('./#/settings/device')
    const panel = page.getByRole('region', { name: 'This device', exact: true })
    await expect(panel.getByRole('combobox')).toHaveValue('auto')
    await expect(panel).toContainText('Automatic: iPhone')
    await expect(panel).toContainText('Safari may delete your progress')
    await panel.getByRole('link', { name: 'Using the app on an iPhone' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'On an iPhone' })).toBeVisible()
    await page.getByRole('link', { name: 'Install the app' }).click()
    await expect(page.getByRole('heading', { name: 'Safari on an iPhone' })).toBeVisible()
  })
})

test.describe('on a tablet that asks for the desktop view', () => {
  test.use({ userAgent: tablet, viewport: { width: 800, height: 1180 }, screen: { width: 800, height: 1280 }, hasTouch: true, isMobile: true })
  test('is not taken for a Linux computer', async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'Firefox cannot imitate a touch device')
    await page.goto('./#/settings/device')
    await expect(page.getByRole('region', { name: 'This device', exact: true })).toContainText('Automatic: Android tablet')
  })
})

test('a wrong guess can be corrected, and the choice is kept', async ({ page }) => {
  await page.goto('./#/settings/device')
  const choice = page.getByLabel('Show help for')
  await choice.selectOption('ipad')
  await page.reload()
  await expect(choice).toHaveValue('ipad')
  await page.goto('./#/help/install')
  await expect(page.locator('#help-install').getByRole('heading', { level: 3 })).toContainText('iPad')
  await page.goto('./#/settings/device')
  await choice.selectOption('auto')
  expect(await page.evaluate(() => localStorage.getItem('shloka-path-device'))).toBeNull()
})

test('every device has a page', async ({ page }) => {
  await page.goto('./#/devices')
  await expect(page.getByRole('heading', { level: 1, name: 'Using the app on each device' })).toBeVisible()
  const links = page.locator('main').getByRole('link')
  await expect(links).toHaveCount(8)
  await links.filter({ hasText: 'Mac' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'On a Mac' })).toBeVisible()
  await expect(page.getByText('not yet on a real one')).toBeVisible()
})
