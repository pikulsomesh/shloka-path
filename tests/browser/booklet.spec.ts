import { expect, test, type Page } from '@playwright/test'

const choose = (page: Page, group: string, option: string) => page.getByRole('group', { name: group }).getByRole('radio', { name: option }).check()

/** Stands in for the print window, which a test cannot close. It notes the title, which names the PDF. */
async function watchPrinting(page: Page) {
  await page.addInitScript(() => {
    window.print = () => {
      dispatchEvent(new Event('beforeprint'))
      document.documentElement.dataset.printed = document.title
      dispatchEvent(new Event('afterprint'))
    }
  })
}

test('a text is printed in the reader’s script, with its meanings and a note on the marks', async ({ page }) => {
  await watchPrinting(page)
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ script: 'devanagari', theme: 'dark', pages: 'scroll' })))
  await page.goto('./#/read/text/vsn')
  if (await page.locator('summary', { hasText: 'Contents' }).isVisible()) await page.getByText('Contents', { exact: true }).click()
  await page.getByRole('link', { name: 'Download or print' }).click()
  await page.getByLabel('Part').selectOption({ label: 'The thousand names' })
  await choose(page, 'Meanings', 'Each word')
  await expect(page.locator('.pages')).toContainText('विष्णुर्-वषट्-कारो')
  await expect(page.locator('.pages article')).toHaveCount(107)
  await expect(page.locator('.pages')).toContainText('The Lord of the past, present and future')
  await expect(page.locator('.pages .note').first()).toContainText('A hyphen is a place to split a long word.')

  const title = await page.title()
  await page.getByRole('main').getByRole('button', { name: 'Print', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-printed', 'Viṣṇu Sahasranāma: The thousand names (Devanagari)')
  expect(await page.title()).toBe(title)

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  await expect(page.locator('.pages .note').first()).toBeVisible()
  await expect(page.locator('.pages .line').first()).toHaveCSS('color', 'rgb(51, 32, 26)')
})

test('a long text is drawn whole only for the printer', async ({ page }) => {
  await page.goto('./#/print/gita')
  await expect(page.getByText('Only the first 150 verses are shown here. The copy has all 701.')).toBeVisible()
  await expect(page.locator('.pages article')).toHaveCount(150)
  // The browser's own Print command draws the rest before it returns.
  const printed = () => page.evaluate(() => {
    dispatchEvent(new Event('beforeprint'))
    const verses = [...document.querySelectorAll('.pages article')]
    dispatchEvent(new Event('afterprint'))
    return { count: verses.length, last: verses.at(-1)?.textContent ?? '' }
  })
  await expect.poll(async () => (await printed()).last).toContain('yogeśvaraḥ')
  expect((await printed()).count).toBe(701)
  await expect(page.locator('.pages article')).toHaveCount(150)
})

test('meanings that cannot be loaded are announced, and can be tried again', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ baseURL, serviceWorkers: 'block' })).newPage()
  let broken = true
  // The build names each file of meanings after its text.
  await page.route(/assets\/vsn-[^/]*\.js/, (route) => (broken ? route.abort() : route.continue()))
  await page.goto('./#/print/vsn')
  await choose(page, 'Meanings', 'Each verse')
  await expect(page.getByRole('alert')).toContainText('could not be loaded')
  broken = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('alert')).toBeHidden()
  await page.close()
})

test('small pages come out as A5', async ({ page, browserName, isMobile }) => {
  test.skip(browserName !== 'chromium' || isMobile, 'Only Chromium can make a PDF in a test.')
  await page.goto('./#/print/pancayudha')
  await choose(page, 'Page', 'Small (A5)')
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  const [, width, height] = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)!
  expect([Math.round(Number(width)), Math.round(Number(height))]).toEqual([420, 595])
})
