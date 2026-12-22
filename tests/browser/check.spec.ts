import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { readCheckFile } from '../../app/review/model'

const card = (page: Page) => page.locator('[data-item]')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('someone else checks a set, and nothing counts until Somesh decides', async ({ page, browser, baseURL }) => {
  // Phones offer to share instead of copying or downloading, and a test cannot see that.
  const plain = () => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'canShare', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('blocked')) } })
  }
  await page.addInitScript(plain)
  await page.goto('./#/review')
  await page.getByRole('combobox', { name: 'What' }).selectOption('Meanings')
  await button(page, 'Make a link for 25 items').click()
  const link = await page.getByRole('textbox', { name: 'Link' }).inputValue()
  await expect(page.getByText('0 of 25 answered')).toBeVisible()

  // The checker's own device knows nothing about Somesh's.
  const other = await browser.newContext({ baseURL })
  const checker = await other.newPage()
  await checker.addInitScript(plain)
  await checker.goto(link)
  await expect(checker.getByRole('heading', { name: 'Please check 25 items' })).toBeVisible()
  const ids: string[] = []
  const answer = async (act: () => Promise<void>) => {
    const id = (await card(checker).getAttribute('data-item'))!
    ids.push(id)
    await act()
    await expect(card(checker)).not.toHaveAttribute('data-item', id)
  }
  await answer(() => button(checker, 'This is right').click())
  await answer(async () => {
    await button(checker, 'Correct').click()
    await checker.getByRole('textbox', { name: 'Explanation' }).fill('A better explanation.')
    await button(checker, 'Save correction').click()
  })
  await checker.reload()
  await expect(checker.getByText('2 of 25 answered.')).toBeVisible()
  await checker.getByLabel('Your name').fill('Asha')
  const download = checker.waitForEvent('download')
  await button(checker, 'Send my answers').click()
  // Closing the checker's window deletes the download, so it is read first.
  const file = readFileSync(await (await download).path())
  expect(readCheckFile(file.toString()).decisions.map(({ id }) => id)).toEqual(ids)
  expect(await checker.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await other.close()

  await page.getByLabel('Add answers from a file').setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: file })
  await expect(page.getByText('2 answers from Asha added.')).toBeVisible()
  await expect(page.getByText('2 of 25 answered')).toBeVisible()
  await expect(button(page, 'Save review file')).toBeDisabled()

  await page.getByRole('link', { name: 'From checkers 2' }).click()
  await expect(card(page)).toHaveAttribute('data-item', ids[1]!)
  await expect(page.getByText('A better explanation.')).toBeVisible()
  await button(page, 'Use this correction').click()
  await expect(card(page)).toHaveAttribute('data-item', ids[0]!)
  await expect(page.getByText('Asha: this is right')).toBeVisible()
  await expect(page.getByText('1 answer is saved on this device only')).toBeVisible()
  const saved = await page.evaluate(() => localStorage.getItem('shloka-path-review')!)
  expect(saved).toContain('A better explanation.')
  expect(saved, 'the checker\'s name must not reach the repository').not.toContain('Asha')
})

test('a link that was cut short says so', async ({ page }) => {
  await page.goto('./#/review/check/s.vsn.17_s.vsn')
  await expect(page.getByRole('heading', { name: 'This link does not work' })).toBeVisible()
})
