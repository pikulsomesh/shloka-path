import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

const menu = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name })
const shelf = (page: Page, name: string) => page.getByRole('list', { name, exact: true })
const title = (page: Page) => page.getByRole('heading', { level: 1 })

const row = (page: Page, name: string) => shelf(page, 'Books').locator('li', { has: page.getByRole('heading', { name, exact: true }) })
/** The filters stand beside the books on a wide screen, and behind a button on a narrow one. */
async function filter(page: Page, ...names: string[]) {
  await expect(page.getByRole('searchbox', { name: 'Find a book by its title' })).toBeVisible() // The filters come after the title.
  const button = page.getByRole('button', { name: /^Filter/ })
  const narrow = await button.isVisible()
  if (narrow) await button.click()
  const place = narrow ? page.getByRole('dialog', { name: 'Filter' }) : page.getByRole('complementary', { name: 'Filters' })
  for (const name of names) await place.getByRole('checkbox', { name }).check()
  if (narrow) await place.getByRole('button', { name: /^Show \d+ books?$/ }).click()
}

test('the Library holds every book, and leads straight to each way of using one', async ({ page }) => {
  await page.goto('./#/today')
  await menu(page, 'Library').click()
  await expect(title(page)).toHaveText('Library')
  await expect(row(page, 'Viṣṇu Sahasranāma')).toBeVisible()
  const all = await shelf(page, 'Books').getByRole('listitem').count()
  await expect(page.getByRole('status').filter({ hasText: 'books' })).toHaveText(`${all} books`)
  await expect(row(page, 'Viṣṇu Sahasranāma')).toContainText('A good first one')
  await expect(row(page, 'Lalitā Sahasranāma')).toContainText('Chanting ready')
  await expect(row(page, 'Śiva Mahimna Stotram')).toContainText(/No chanting yet|Can be made on this device/)
  await expect(row(page, 'Śiva Mahimna Stotram').getByRole('link', { name: /^Listen/ })).toHaveCount(0)
  await expect(row(page, 'Padma Purāṇa')).toContainText('Meanings for some chapters')
  await row(page, 'Śrī Pañcāyudha Stotram').getByRole('link', { name: /^Listen/ }).click()
  await expect(title(page)).toHaveText('Listen')
  await expect(page.getByRole('region', { name: 'Now playing' })).toContainText('Śrī Pañcāyudha Stotram')
})

test('filters narrow the list, can be taken off, and are still there after Back', async ({ page }) => {
  await page.goto('./#/library')
  await filter(page, 'Stotrams', 'Chanting ready')
  const chosen = shelf(page, 'Chosen filters')
  await expect(chosen).toContainText(/Stotrams.*Chanting ready/)
  await expect(row(page, 'Śrī Pañcāyudha Stotram')).toBeVisible()
  await expect(row(page, 'Madhurāṣṭakam')).toHaveCount(0)
  await row(page, 'Śrī Pañcāyudha Stotram').getByRole('link', { name: /^Practise/ }).click()
  await expect(title(page)).toHaveText('Śrī Pañcāyudha Stotram')
  await page.goBack()
  await expect(chosen).toContainText(/Stotrams.*Chanting ready/)
  await chosen.getByRole('button', { name: 'Remove Chanting ready' }).click()
  await expect(row(page, 'Madhurāṣṭakam')).toBeVisible()
  await chosen.getByRole('button', { name: 'Clear all' }).click()
  await expect(chosen).toHaveCount(0)
  await page.getByRole('searchbox', { name: 'Find a book by its title' }).fill('lalitha')
  await expect(shelf(page, 'Books').getByRole('listitem')).toContainText(['Lalitā Sahasranāma'])
  await page.getByRole('link', { name: 'Search inside the books' }).click()
  await expect(page.getByRole('searchbox', { name: /^Find a text/ })).toHaveValue('lalitha')
})

test('a favourite book stands on top in Read and Practise, and stays out of the saved verses', async ({ page }) => {
  await page.goto('./#/read')
  await expect(shelf(page, 'Good ones to begin with')).toBeVisible()
  await page.getByRole('link', { name: /^Choose from all \d+ books$/ }).click()
  await expect(page.getByText('Choose a book to read.')).toBeVisible()
  for (const name of ['Madhurāṣṭakam', 'Padma Purāṇa']) await page.getByRole('button', { name: `Favourite, ${name}`, exact: true }).click()
  await menu(page, 'Read').click()
  await expect(shelf(page, 'Your favourites').getByRole('link')).toHaveCount(2)
  // A long book has no lessons yet.
  await menu(page, 'Practise').click()
  await expect(shelf(page, 'Your favourites').getByRole('link')).toHaveText(['Madhurāṣṭakam'])
  await shelf(page, 'Your favourites').getByRole('link').click()
  await expect(page.getByRole('region', { name: 'Madhurāṣṭakam' })).toBeVisible()
  await page.goto('./#/library/mine=favourites')
  await expect(page.getByRole('status').filter({ hasText: 'books' })).toHaveText('2 books')
  await page.goto('./#/saved')
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})

test('books used last come first, long ones too', async ({ page }) => {
  await page.goto('./#/read/text/madhurashtakam')
  await expect(title(page)).toHaveText('Madhurāṣṭakam')
  await page.goto('./#/book/padma-purana')
  await expect(title(page)).toHaveText('Padma Purāṇa')
  await page.goto('./#/read')
  await expect(shelf(page, 'Used last').getByRole('listitem')).toHaveText(['Padma Purāṇa', 'Madhurāṣṭakam'])
})

test('coming to choose a book to hear, its title starts Listen', async ({ page }) => {
  await page.goto('./#/listen')
  await page.getByRole('link', { name: /^Choose from all/ }).click()
  await expect(page.getByText('Choose a book to hear.')).toBeVisible()
  await expect(row(page, 'Śiva Mahimna Stotram')).toHaveCount(0)
  await row(page, 'Viṣṇu Sahasranāma').getByRole('heading').getByRole('link').click()
  await expect(title(page)).toHaveText('Listen')
})

test('Settings shows a new reader what to tap first, until they have begun', async ({ page }) => {
  await page.goto('./#/settings')
  await page.getByRole('region', { name: 'New here? Tap this first' }).getByRole('link', { name: 'Start with verse 1' }).click()
  await expect(page).toHaveURL(/#\/read\/vsn-names-1/)
  await page.goto('./#/settings')
  await expect(title(page)).toHaveText('Settings')
  await expect(page.getByRole('region', { name: 'New here? Tap this first' })).toHaveCount(0)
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
    await shelf(page, 'Good ones to begin with').getByRole('link', { name: 'Madhurāṣṭakam' }).click()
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

test('the Library and the books on each page can be used, and fit a narrow phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const meanings of ['en', 'hi', 'or']) {
    await page.goto('./#/credits')
    await page.evaluate((saved) => localStorage.setItem('shloka-path-settings', saved), JSON.stringify({ meanings, menus: 'on', size: 'huge' }))
    await page.reload()
    for (const address of ['library', 'library/kind=stotrams,names/sound=ready', 'read', 'listen', 'practise', 'by-heart']) {
      await page.goto(`./#/${address}`)
      await expect(page.locator('.books, .mine')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${address} in ${meanings}`).toBeLessThanOrEqual(0)
    }
    await page.goto('./#/library')
    await page.locator('.filter').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map(({ id, nodes }) => `${id} at ${nodes[0]?.target}`)).toEqual([])
  }
})
