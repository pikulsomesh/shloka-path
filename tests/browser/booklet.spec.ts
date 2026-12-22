import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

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

test('a text is printed in the reader’s script, with its meanings and the unreviewed note', async ({ page }) => {
  await watchPrinting(page)
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ script: 'devanagari', theme: 'dark' })))
  await page.goto('./#/read/text/vsn')
  if (await page.locator('summary', { hasText: 'Contents' }).isVisible()) await page.getByText('Contents', { exact: true }).click()
  await page.getByRole('link', { name: 'Print or save as PDF' }).click()
  await page.getByLabel('Part').selectOption({ label: 'The thousand names' })
  await choose(page, 'Meanings', 'Each word')
  await expect(page.locator('.pages')).toContainText('विष्णुर्-वषट्-कारो')
  await expect(page.locator('.pages article')).toHaveCount(107)
  await expect(page.locator('.pages')).toContainText('The Lord of the past, present and future')
  await expect(page.locator('.pages .note').first()).toContainText('Unreviewed.')

  const title = await page.title()
  await page.getByRole('main').getByRole('button', { name: 'Print or save as PDF' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-printed', 'Viṣṇu Sahasranāma: The thousand names (Devanagari)')
  expect(await page.title()).toBe(title)

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  await expect(page.locator('.pages .note').first()).toBeVisible()
  await expect(page.locator('.pages .line').first()).toHaveCSS('color', 'rgb(51, 32, 26)')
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
