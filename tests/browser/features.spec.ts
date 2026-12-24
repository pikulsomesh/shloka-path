import { expect, test } from '@playwright/test'

test('Home never tells anybody what is new, whoever they are', async ({ page }) => {
  // As the browser is left by a version of the app that had notes on each release.
  await page.addInitScript(() => {
    localStorage.setItem('shloka-path-settings', '{"size":"medium"}')
    localStorage.setItem('shloka-path-news', 'an-older-release')
  })
  await page.goto('./')
  await expect(page.locator('[data-offline=ready]')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('main')).not.toContainText(/\bnew:|what is new|saved on this device/i)
  await expect(page.getByRole('button', { name: 'Hide' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /what is new/i })).toHaveCount(0)
})

test('every line on help/features opens a page that exists', async ({ page }) => {
  await page.goto('./#/help/features')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const links = await page.locator('#help-features a').evaluateAll((all) => [...new Set(all.map((each) => each.getAttribute('href')!))])
  expect(links.length).toBeGreaterThan(15)
  for (const href of links) {
    await page.goto(`./${href}`)
    const heading = page.getByRole('heading', { level: 1 }).or(page.locator('main'))
    await expect(heading.first(), href).toBeVisible()
    // An address the app does not know opens Home.
    await expect(page.getByRole('heading', { level: 1, name: 'Home' }), href).toHaveCount(0)
  }
})

test('Home and the list of features fit a narrow phone in Hindi and Odia', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const meanings of ['hi', 'or']) {
    await page.goto('./#/today')
    await page.evaluate((saved) => { localStorage.setItem('shloka-path-settings', saved) }, JSON.stringify({ meanings, menus: 'on', size: 'huge' }))
    await page.reload()
    for (const route of ['today', 'help/features']) {
      await page.goto(`./#/${route}`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/[\u0900-\u0b7f]/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${meanings} ${route}`).toBeLessThanOrEqual(320)
    }
  }
})

test('Home names the text in the letters of the reader', async ({ page }) => {
  const card = page.locator('main section').first()
  const open = async (set: Record<string, string>) => {
    await page.goto('./#/today')
    await page.evaluate((s) => localStorage.setItem('shloka-path-settings', JSON.stringify(s)), set)
    await page.reload()
    await expect(card.getByRole('heading')).toBeVisible()
  }
  await open({ script: 'roman', meanings: 'en' })
  await expect(card).toContainText('विष्णु सहस्रनाम')
  await expect(card).not.toContainText('विश्वं')
  await open({ script: 'odia', meanings: 'en' })
  await expect(card).toContainText('ବିଷ୍ଣୁ ସହସ୍ରନାମ')
  await expect(card).not.toContainText('विष्णु')
  // In Hindi the title below has the name in the same letters, so it stands there once.
  await open({ script: 'devanagari', meanings: 'hi', menus: 'on' })
  await expect(card).toContainText('विष्णु सहस्रनाम')
  expect((await card.innerText()).split('विष्णु सहस्रनाम')).toHaveLength(2)
})
