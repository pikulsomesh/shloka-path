import { expect, test } from '@playwright/test'

const commit = process.env.LIVE_COMMIT?.slice(0, 7)

test('the published site loads, is this version, and works offline', async ({ page, context }, info) => {
  // GitHub Pages can take a minute or two to show a new version.
  await expect(async () => {
    await page.goto(`./?fresh=${Date.now()}#/status`)
    const shown = page.getByTestId('commit')
    if (commit) await expect(shown).toHaveText(commit, { timeout: 5000 })
    else await expect(shown).toBeVisible({ timeout: 5000 })
  }).toPass({ timeout: 150_000, intervals: [5000] })

  await page.goto('./')
  await expect(page.locator('[data-offline=ready]')).toBeVisible({ timeout: 30_000 })
  await page.screenshot({ path: `screenshots/${info.project.name}-today.png`, fullPage: true })

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('./#/credits')
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
  await page.screenshot({ path: `screenshots/${info.project.name}-credits-offline.png`, fullPage: true })
})
