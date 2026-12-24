import { expect, test } from '@playwright/test'

const BLINK = 'AppleWebKit/537.36 (KHTML, like Gecko)'
const APPLE = 'AppleWebKit/605.1.15 (KHTML, like Gecko)'
const cases = [
  { title: 'Samsung Internet on Android', step: 'Add page to', userAgent: `Mozilla/5.0 (Linux; Android 10; K) ${BLINK} SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36` },
  { title: 'Safari on an iPhone', step: 'Add to Home Screen', userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${APPLE} Version/26.0 Mobile/15E148 Safari/604.1` },
  { title: 'Edge on Windows', step: 'Install this site as an app', userAgent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${BLINK} Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0` },
]

for (const { title, step, userAgent } of cases) {
  test.describe(title, () => {
    test.use({ userAgent })
    test('shows its own steps and no others', async ({ page }) => {
      await page.goto('./#/help/install')
      const section = page.locator('#help-install')
      await expect(section.getByRole('heading', { name: title })).toBeVisible()
      await expect(section.getByRole('listitem').filter({ hasText: step })).toBeVisible()
      await expect(section.getByRole('heading', { level: 3 })).toHaveCount(1)
    })
  })
}

test('steps for another device can be looked up', async ({ page }) => {
  await page.goto('./#/help/install')
  const section = page.locator('#help-install')
  await section.getByLabel('Steps for another device').selectOption('iPad')
  await expect(section.getByRole('heading', { name: 'Safari on an iPad' })).toBeVisible()
  await expect(section).toContainText('at the top of the screen')
})

test('the install button opens the browser’s own window, and the steps stay if it is refused', async ({ page }) => {
  await page.goto('./#/help/install')
  const section = page.locator('#help-install')
  await expect(section.getByRole('heading', { level: 3 })).toBeVisible()
  await page.evaluate(() => {
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => { document.title = 'asked' },
    })
    dispatchEvent(offer)
  })
  await section.getByRole('button', { name: 'Install Shloka Path' }).click()
  await expect(page).toHaveTitle('asked')
  await expect(section.getByRole('list')).toBeVisible()
  await page.evaluate(() => dispatchEvent(new Event('appinstalled')))
  await expect(section.getByText('You are using the installed app.')).toBeVisible()
})

test('Home has the install button right below the name of the day, until the app is installed', async ({ page }) => {
  await page.goto('./')
  const link = page.getByRole('link', { name: 'Install the app' })
  await expect(link).toHaveAttribute('href', '#/help/install')
  await expect(page.locator('section[aria-labelledby="name-of-day"] + p').getByRole('link')).toHaveText('Install the app')

  await page.evaluate(() => {
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => { document.title = 'asked' },
    })
    dispatchEvent(offer)
  })
  await page.getByRole('button', { name: 'Install the app' }).click()
  await expect(page).toHaveTitle('asked')
  // The browser asks only once, so after a refusal the button leads to the steps.
  await expect(link).toBeVisible()
  await page.evaluate(() => dispatchEvent(new Event('appinstalled')))
  await expect(link).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Name of the day' })).toBeVisible()
})
