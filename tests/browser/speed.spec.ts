import { expect, test } from '@playwright/test'

/** Distance from the top of the window, in whole pixels. */
const top = (id: string) => Math.round(document.getElementById(id)!.getBoundingClientRect().top)

test('a verse deep in the text opens at the top of the screen and stays there', async ({ page }) => {
  await page.goto('./#/read')
  const names = await page.evaluate(() => [...document.querySelectorAll('article')].map(({ id }) => id).filter((id) => id.startsWith('vsn-names-')))
  for (const id of [names[Math.floor(names.length / 2)]!, 'vsn-names-5']) {
    await page.goto('about:blank')
    await page.goto(`./#/read/${id}`)
    // Just below the row of view buttons, which stays at the top.
    await expect.poll(() => page.evaluate(top, id)).toBe(72)
    await page.waitForTimeout(500)
    expect(await page.evaluate(top, id)).toBe(72)
  }
})

test('the commentary is loaded when a name is opened, and not before', async ({ page }) => {
  const loaded: string[] = []
  page.on('request', (request) => loaded.push(request.url()))
  await page.route('**/assets/names.data-*.js', (route) => route.abort(), { times: 1 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'serviceWorker', { value: undefined }))
  await page.goto('./#/read')
  await expect(page.locator('#vsn-names-1')).toBeVisible()
  expect(loaded.filter((url) => url.includes('names.data'))).toEqual([])

  const details = page.getByRole('dialog')
  await page.goto('./#/read/vsn-names-1/1')
  await expect(details).toContainText('The commentary could not be loaded')
  await page.keyboard.press('Escape')
})

test('the commentary opens without a connection', async ({ page, context }) => {
  await page.goto('./')
  await expect(page.locator('[data-offline=ready]')).toBeVisible()
  await context.setOffline(true)
  await page.goto('./#/read/vsn-names-1/1')
  await page.reload()
  await page.getByRole('dialog').getByText('Śaṅkara’s commentary').click()
  await expect(page.getByRole('dialog')).toContainText('the cause of origin, preservation')
})
