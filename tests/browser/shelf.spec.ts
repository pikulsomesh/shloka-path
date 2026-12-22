import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const menu = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })
const shelf = (page: Page, name: string) => page.getByRole('list', { name, exact: true })
const title = (page: Page) => page.getByRole('heading', { level: 1 })

const lists = [
  'Viṣṇu Sahasranāma', 'Lalitā Sahasranāma', 'Śiva Sahasranāma', 'Lalitā Triśatī',
  '108 names of Gaṇeśa', '108 names of Śiva', '108 names of Lakṣmī', '108 names of Kṛṣṇa',
  '108 names of Rāma', '108 names of Hanumān', '108 names of Durgā', '108 names of Sarasvatī',
  '100 names of Viṣṇu', '108 names of Sūrya', '108 names of Subrahmaṇya',
]

test('Read, Listen and Practise each open on all the texts, and a chosen one opens at its title', async ({ page }) => {
  await page.goto('./#/today')
  for (const name of ['Read', 'Listen', 'Practise']) {
    await menu(page, name).click()
    await expect(title(page)).toHaveText(name)
    await expect(shelf(page, 'Lists of names').getByRole('listitem')).toHaveText(name === 'Listen' ? lists.map((text) => new RegExp(`^${text}\\s+(No chanting yet|Ready)`)) : lists)
    if (name === 'Listen') await expect(shelf(page, 'Lists of names')).toContainText(/Viṣṇu Sahasranāma\s*Ready.*Lalitā Sahasranāma\s*No chanting yet/)
    await expect(shelf(page, 'Daily prayers')).toBeVisible()
    await shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' }).click()
    await expect(title(page)).toHaveText(name === 'Listen' ? 'Listen' : 'Madhurāṣṭakam')
    await expect(title(page)).toBeFocused()
    await expect(title(page)).toBeInViewport()
    if (name === 'Listen') await expect(page.getByRole('region', { name: 'Now playing' })).toContainText('Madhurāṣṭakam')
    await page.goBack()
    await expect(title(page)).toHaveText(name)
  }
})

test('texts are switched from inside one, and the ones used last come first', async ({ page }) => {
  await page.goto('./#/read')
  await expect(shelf(page, 'Used last')).toHaveCount(0)
  await shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' }).click()
  await page.getByText('All texts', { exact: true }).click()
  await expect(shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' })).toHaveAttribute('aria-current', 'true')
  await shelf(page, 'Gītā and Purāṇas').getByRole('link', { name: 'Bhagavad Gītā' }).click()
  await expect(title(page)).toContainText('Bhagavad Gītā')
  await expect(title(page)).toBeFocused()
  await expect(shelf(page, 'Hymns')).toHaveCount(0)
  await menu(page, 'Read').click()
  await expect(shelf(page, 'Used last').getByRole('listitem')).toHaveText(['Bhagavad Gītā, chapters 12 and 15', 'Madhurāṣṭakam'])
})

test('Read goes on at the verse that was left', async ({ page }) => {
  await page.goto('./#/read/madhurashtakam-3')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('shloka-path-reading-place'))).toContain('madhurashtakam-3')
  await menu(page, 'Read').click()
  await expect(title(page)).toHaveText('Read')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.getByRole('link', { name: 'Continue: Madhurāṣṭakam, Verse 3' }).click()
  await expect(page.locator('#madhurashtakam-3')).toBeInViewport()
})

test('Listen goes on with one tap, and can be paused beside the texts', async ({ page }) => {
  await page.goto('./#/listen/text/pancayudha')
  await menu(page, 'Listen').click()
  await page.getByRole('link', { name: 'Play: Śrī Pañcāyudha Stotram' }).click()
  await expect(page.getByRole('region', { name: 'Now playing' })).toContainText('Śrī Pañcāyudha Stotram')
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await menu(page, 'Listen').click()
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
})

for (const [address, start] of [['practise', 'Start learning'], ['by-heart', 'Start']] as const) {
  test(`${address} shows the levels of the chosen text, and goes on with the text practised last`, async ({ page }) => {
    await page.goto(`./#/${address}`)
    await expect(page.getByRole('link', { name: `${start}: Verse 1` })).toHaveAttribute('href', `#/${address}/vsn-names-1`)
    await shelf(page, 'Hymns').getByRole('link', { name: 'Madhurāṣṭakam' }).click()
    await expect(page.getByRole('region', { name: 'Madhurāṣṭakam' })).toBeVisible()
    await expect(page.getByRole('link', { name: `${start}: Verse 1` })).toHaveAttribute('href', `#/${address}/madhurashtakam-1`)

    await page.goto('./#/by-heart/madhurashtakam-1')
    await page.getByRole('button', { name: 'Hide some words' }).click()
    while (await page.getByRole('button', { name: 'Hide more words' }).isVisible()) await page.getByRole('button', { name: 'Hide more words' }).click()
    await page.getByRole('button', { name: 'I have said it' }).click()
    await page.getByRole('button', { name: 'Easy', exact: true }).click()
    await expect(page.getByRole('link', { name: /^Next: / })).toBeVisible()
    await page.goto(`./#/${address}`)
    await expect(page.getByRole('link', { name: /^Continue: / })).toHaveAttribute('href', new RegExp(`^#/${address}/madhurashtakam-`))
    await page.goto('./#/today')
    await expect(page.getByRole('region', { name: 'Start here' }).getByRole('link', { name: /^Continue/ })).toHaveAttribute('href', /madhurashtakam-/)
  })
}

test('the shelf can be read and used, and fits a narrow phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const meanings of ['en', 'hi', 'or']) {
    await page.goto('./#/credits')
    await page.evaluate((saved) => localStorage.setItem('shloka-path-settings', saved), JSON.stringify({ meanings, menus: 'on', size: 'huge' }))
    await page.reload()
    for (const address of ['read', 'listen', 'practise', 'by-heart']) {
      await page.goto(`./#/${address}`)
      await expect(page.locator('.shelves')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${address} in ${meanings}`).toBeLessThanOrEqual(0)
    }
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  }
})
