import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('sync is offered, and nothing outside this site is contacted until it is chosen', async ({ page, baseURL }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(new URL(baseURL!).origin)) outside.push(request.url())
  })
  await page.goto('./#/settings')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('./#/today')
  await expect(page.getByRole('banner').getByRole('button', { name: 'Sign in' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(outside).toEqual([])
})

test('the first visit offers an account once, and a failed connection is explained in the panel', async ({ page }) => {
  await page.route(/googleapis|firebaseapp|apis\.google|gstatic/, (route) => route.abort())
  await page.goto('./')
  await expect(page.getByRole('main')).toContainText('The app works without it too.')
  await page.getByRole('main').getByRole('button', { name: 'Sign in or sign up' }).click()
  const panel = page.getByRole('dialog', { name: 'Sign in or sign up' })
  await expect(panel).toContainText('New here? The same button makes your account.')
  await expect(panel.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled()
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toBeHidden()
  await page.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByRole('main').getByRole('button', { name: 'Sign in or sign up' })).toHaveCount(0)
})

for (const signedIn of [false, true]) test(`the top of the page stays on one row when signed ${signedIn ? 'in' : 'out'}`, async ({ page }) => {
  // Without the sign-in code the app still knows that this browser signed in earlier, and says that it cannot sync.
  await page.route(/assets\/firebase/, (route) => route.abort())
  if (signedIn) await page.addInitScript(() => localStorage.setItem('shloka-path-sync', JSON.stringify({ uid: 'x', signedIn: true, joined: true })))
  await page.goto('./#/credits')
  const header = page.getByRole('banner')
  const parts = [header.getByRole('link', { name: 'Shloka Path' }), header.getByLabel('Change language'), header.getByLabel('Change script'), header.getByRole('button', { name: /colours$/ }), header.getByRole('button', { name: signedIn ? 'Not synced' : 'Sign in' })]
  for (const width of [320, 360, 412, 700, 768, 800, 900, 960, 1000, 1024, 1100, 1160, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    // The narrowest phones have Settings only at the foot of the page.
    await expect(header.getByRole('link', { name: 'Settings' })).toBeVisible({ visible: width >= 400 })
    const middles = await Promise.all(parts.map(async (part) => { const box = (await part.boundingBox())!; return Math.round(box.y + box.height / 2) }))
    // The smallest phones may need a second row where letters are wide.
    if (width >= 360) expect(Math.max(...middles) - Math.min(...middles), `${width}: ${middles}`).toBeLessThanOrEqual(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), String(width)).toBeLessThanOrEqual(0)
    // From 48rem the menu shares the row, on a computer.
    const menu = (await header.getByRole('navigation').boundingBox())!
    if (width >= 768 && !(await page.evaluate(() => matchMedia('(pointer: coarse)').matches))) expect(menu.y, String(width)).toBeLessThan(middles[0]!)
  }
})
