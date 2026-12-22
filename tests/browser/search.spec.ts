import { expect } from '@playwright/test'
import { test } from './scroll'

test('finds a name from a loose spelling and opens it in its verse', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const box = page.getByRole('searchbox', { name: 'Find a text, verse, story or page' })
  await box.fill('hrushikesh')
  const first = page.getByRole('search').getByRole('listitem').first()
  await expect(first).toContainText('hṛṣīkeśaḥ')
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(extra).toBeLessThanOrEqual(0)
  await first.getByRole('link').click()
  await expect(page).toHaveURL(/#\/read\/vsn-names-6\/47$|#\/read\/vsn-names-6\/48$/)
  await expect(box).toHaveValue('')
  await expect(page.locator('#vsn-names-6')).toBeInViewport()
})

test('a number and Enter jump to the verse, also a second time', async ({ page }) => {
  await page.goto('./#/read/text/vsn')
  const box = page.getByRole('searchbox')
  for (let turn = 0; turn < 2; turn++) {
    await box.fill('9')
    await box.press('Enter')
    await expect(page).toHaveURL(/#\/read\/vsn-names-9$/)
    await expect(page.locator('#vsn-names-9')).toBeInViewport()
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(400) // long enough for the reader to save its place
  }
})

test('results follow the chosen script', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Script', { exact: true }).selectOption('devanagari')
  await page.goto('./#/read/text/vsn')
  await page.getByRole('searchbox').fill('विष्णु')
  await expect(page.getByRole('search').getByRole('listitem').first()).toContainText('विष्णुः')
  await page.getByRole('searchbox').fill('zzzz')
  await expect(page.getByRole('search').getByRole('status')).toContainText('Nothing found')
})

test('a number opens the verse of the text being read, and results name their text', async ({ page }) => {
  await page.goto('./#/read/lsn-names-1')
  const box = page.getByRole('searchbox')
  await box.fill('9')
  await expect(page.getByRole('search').getByRole('listitem').filter({ hasText: 'Viṣṇu Sahasranāma' }).first()).toBeVisible()
  await box.press('Enter')
  await expect(page).toHaveURL(/#\/read\/lsn-names-9$/)
})

test('finds texts, stories, guides and pages, and says what each one is', async ({ page }) => {
  await page.goto('./#/read')
  const box = page.getByRole('searchbox')
  const results = page.getByRole('search').getByRole('listitem')
  for (const [typed, kind, title, address] of [
    ['birth star', 'Page', 'Your birth star', '#/birth-star'],
    ['narasimha story', 'Story', 'The lion in the pillar', '#/stories/man-lion'],
    ['bhagavad gita', 'Text', 'Bhagavad Gītā', '#/read/gita-1-1'],
    ['chalisa', 'Book', 'Hanumān Chālīsā', '#/book/hanuman-chalisa'],
    ['suprabhatam', 'Text', 'Śrī Veṅkaṭeśa Suprabhātam', '#/read/venkatesha-suprabhatam-1'],
    ['ekadashi', 'Page', 'Ekadashi', '#/ekadashi'],
  ] as const) {
    await box.fill(typed)
    await expect(results.first()).toContainText(title)
    await expect(results.first()).toContainText(kind)
    await expect(results.first().getByRole('link')).toHaveAttribute('href', address)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  }
  await box.fill('narasimha story')
  await box.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The lion in the pillar')
})

test('a festival opens at its own place', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('searchbox').fill('narasimha jayanti')
  await page.getByRole('searchbox').press('Enter')
  await expect(page).toHaveURL(/#\/festivals\/narasimha-jayanti$/)
  await expect(page.locator('#narasimha-jayanti')).toBeInViewport({ timeout: 15_000 })
})

test('Japa finds only verses and names', async ({ page }) => {
  await page.goto('./#/japa')
  await page.getByRole('searchbox', { name: 'Find a name or a line' }).fill('ekadashi')
  await expect(page.getByRole('search').getByRole('status')).not.toBeEmpty()
  for (const link of await page.getByRole('search').getByRole('listitem').getByRole('link').all()) await expect(link).toHaveAttribute('href', /^#\/japa\//)
  await expect(page.getByRole('search').getByText('Guide for the day')).toHaveCount(0)
})

test('in Hindi, a Hindi word finds the meaning and the page, and both are shown in Hindi', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('hi')
  await page.goto('./#/read')
  const results = page.getByRole('search').getByRole('listitem')
  await page.getByRole('searchbox').fill('त्योहार')
  await expect(results.first()).toContainText('त्योहार')
  await expect(results.first().getByRole('link')).toHaveAttribute('href', '#/festivals')
  await page.getByRole('searchbox').fill('कमल')
  await expect(results.first().locator('[lang=hi]')).toContainText('कमल')
})

test('verses, texts and pages are found when the stories cannot be loaded', async ({ page }) => {
  let asked = 0
  await page.route(/assets\/vsn-[^/]*\.js/, (route) => {
    asked++
    return route.abort()
  })
  await page.goto('./#/read')
  await page.getByRole('searchbox').fill('birth star')
  await expect(page.getByRole('search').getByRole('listitem').first()).toContainText('Your birth star')
  await page.getByRole('searchbox').fill('zzzz')
  await expect(page.getByRole('search').getByRole('status')).toContainText('Nothing found')
  // Only a change of the words asks again.
  await page.waitForTimeout(300)
  const before = asked
  await page.waitForTimeout(500)
  expect(asked).toBe(before)
})
