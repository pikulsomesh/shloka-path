import { expect, test } from '@playwright/test'

test('opens, moves between pages and has no errors', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
  })
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Credits' }).click()
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
  await expect(page.getByText('Voice by Vāgdhenu')).toBeVisible()
  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByText('Live empty site')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
  expect(problems).toEqual([])
})

test('nothing is wider than the screen', async ({ page }) => {
  for (const name of ['today', 'read', 'settings', 'status', 'credits']) {
    await page.goto(`./#/${name}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(extra, name).toBeLessThanOrEqual(0)
  }
})

test('can be installed from its subfolder', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const address = new URL(href!, page.url())
  const manifest = await (await request.get(address.href)).json()
  expect(new URL(manifest.start_url, address).pathname).toBe('/shloka-path/')
  expect(new URL(manifest.scope, address).pathname).toBe('/shloka-path/')
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, address).href)
    expect(response.headers()['content-type'], icon.src).toContain('image/')
  }
})
