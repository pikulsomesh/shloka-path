import { expect, test } from '@playwright/test'

test('the festival list opens from Ekadashi, with the next one first', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 9))
  await page.goto('./#/ekadashi')
  await page.getByRole('link', { name: 'Festival days' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Festival days' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(8)
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('Bhīṣma Aṣṭamī')
  await expect(page.getByText('Smarta: Sun, Feb 14, 2027')).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Ekadashi' })).toHaveAttribute('aria-current')
  await page.getByRole('link', { name: 'Rāma among the thousand names' }).click()
  await expect(page.locator('#vsn-names-43')).toBeInViewport()
})

test('Today has a card only from the day before a festival to its last day', async ({ page }) => {
  const card = page.getByRole('region', { name: 'Festival days' })
  for (const [day, title] of [[12, ''], [13, 'Śrī Rāma Navamī is tomorrow'], [14, 'Śrī Rāma Navamī is today'], [15, '']] as const) {
    await page.clock.setFixedTime(new Date(2027, 3, day, 9))
    await page.goto('./#/settings')
    await page.goto('./#/today')
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
    if (title) await expect(card.getByRole('heading', { name: title })).toBeVisible()
    else await expect(card).toHaveCount(0)
  }
})

test('two festivals on one day share a card', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 9))
  await page.goto('./')
  const card = page.getByRole('region', { name: 'Festival days' })
  await expect(card.getByRole('heading')).toHaveText(['Gītā Jayantī is today for Vaishnavas', 'Vaikuṇṭha Ekādaśī is today for Vaishnavas'])
  await expect(page.locator('main .filled')).toHaveCount(1)
})
