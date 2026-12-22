import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const unfold = (page: Page, name: string) => page.getByText(name, { exact: true }).click()
const shelf = (page: Page, name: string) => page.getByRole('list', { name, exact: true })

test('Read finds any text on a shelf, and shows the ones used last first', async ({ page }) => {
  await page.goto('./#/read')
  await unfold(page, 'All texts')
  await expect(shelf(page, 'Used last')).toHaveCount(0)
  await expect(shelf(page, 'The thousand names').getByRole('listitem')).toHaveText(['Viṣṇu Sahasranāma', 'Lalitā Sahasranāma'])
  await shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Madhurāṣṭakam')
  await expect(shelf(page, 'Hymns')).toBeHidden()

  await unfold(page, 'All texts')
  await expect(shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' })).toHaveAttribute('aria-current', 'true')
  await shelf(page, 'From the Gītā and Purāṇas').getByRole('link', { name: 'Bhagavad Gītā' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bhagavad Gītā')
  await unfold(page, 'All texts')
  await expect(shelf(page, 'Used last').getByRole('listitem')).toHaveText(['Madhurāṣṭakam', 'Viṣṇu Sahasranāma'])
})

test('Read opens again at the text that was left', async ({ page }) => {
  await page.goto('./#/read/madhurashtakam-3')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toContain('madhurashtakam-')
  await page.goto('./#/today')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Read' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Madhurāṣṭakam')
  await expect(page.locator('#madhurashtakam-3')).toBeInViewport()
})

for (const [address, start, again] of [['practise', 'Start learning', 'Continue'], ['by-heart', 'Start', 'Continue']] as const) {
  test(`${address} shows the levels of one text, and goes on with the text practised last`, async ({ page }) => {
    await page.goto(`./#/${address}`)
    await expect(page.getByRole('region', { name: 'Viṣṇu Sahasranāma' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Madhurāṣṭakam' })).toHaveCount(0)
    await unfold(page, 'Choose another text')
    await shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' }).click()
    await expect(page.getByRole('region', { name: 'Madhurāṣṭakam' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Viṣṇu Sahasranāma' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: `${start}: Verse 1` })).toHaveAttribute('href', new RegExp(`^#/${address}/madhurashtakam-`))
    await page.goBack()
    await expect(page.getByRole('region', { name: 'Viṣṇu Sahasranāma' })).toBeVisible()

    await page.goto('./#/by-heart/madhurashtakam-1')
    await page.getByRole('button', { name: 'Hide some words' }).click()
    while (await page.getByRole('button', { name: 'Hide more words' }).isVisible()) await page.getByRole('button', { name: 'Hide more words' }).click()
    await page.getByRole('button', { name: 'I have said it' }).click()
    await page.getByRole('button', { name: 'Easy', exact: true }).click()
    await expect(page.getByRole('link', { name: /^Next: / })).toBeVisible()
    await page.goto(`./#/${address}`)
    await expect(page.getByRole('region', { name: 'Madhurāṣṭakam' })).toBeVisible()
    await expect(page.getByRole('link', { name: new RegExp(`^${again}: `) })).toHaveAttribute('href', new RegExp(`^#/${address}/madhurashtakam-`))
    await page.goto('./#/today')
    await expect(page.getByRole('region', { name: 'Start here' }).getByRole('link', { name: /^Continue/ })).toHaveAttribute('href', /madhurashtakam-/)
  })
}

test('the open shelf can be read and used, and fits a narrow phone in every language', async ({ page }) => {
  for (const [meanings, address, title] of [['en', 'read', 'All texts'], ['hi', 'practise', 'दूसरा पाठ चुनें'], ['or', 'by-heart', 'ଅନ୍ୟ ପାଠ ବାଛନ୍ତୁ']] as const) {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('./#/credits')
    await page.evaluate((saved) => localStorage.setItem('shloka-path-settings', saved), JSON.stringify({ meanings, menus: 'on', size: 'huge' }))
    await page.goto(`./#/${address}`)
    await page.reload()
    await unfold(page, title)
    await expect(page.locator('.shelves')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).include('.shelves').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  }
})
