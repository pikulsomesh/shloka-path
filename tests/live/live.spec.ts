import { expect, test } from '@playwright/test'

const commit = process.env.LIVE_COMMIT?.slice(0, 7)

test('the published site loads, is this version, and works offline', async ({ page, context }, info) => {
  // GitHub Pages can take a minute or two to show a new version.
  await expect(async () => {
    await page.goto(`./?fresh=${Date.now()}#/about-app`)
    const shown = page.getByTestId('commit')
    if (commit) await expect(shown).toHaveText(commit, { timeout: 5000 })
    else await expect(shown).toBeVisible({ timeout: 5000 })
  }).toPass({ timeout: 150_000, intervals: [5000] })

  // For 10 minutes after a release, GitHub's servers may still hand out files of the one before. The app never saves a
  // mixture, and tries again at the next visit. So this visits again until those 10 minutes are over.
  await expect(async () => {
    await page.goto('about:blank')
    await page.goto('./')
    const offline = page.locator('[data-offline]')
    await expect(offline).toHaveAttribute('data-offline', /ready|failed/, { timeout: 60_000 })
    const state = await offline.getAttribute('data-offline')
    if (state !== 'ready') console.log(`${info.project.name}: offline is "${state}" at ${new Date().toISOString()}`)
    expect(state).toBe('ready')
  }).toPass({ timeout: 720_000, intervals: [30_000] })
  await page.screenshot({ path: `screenshots/${info.project.name}-today.png`, fullPage: true })

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('./#/credits')
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
  await page.screenshot({ path: `screenshots/${info.project.name}-credits-offline.png`, fullPage: true })
})
