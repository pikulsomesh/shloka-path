import { expect, test } from '@playwright/test'

test('a verse of names opens to its whole meaning', async ({ page }) => {
  await page.goto('./#/read/vsn-names-1')
  const verse = page.locator('#vsn-names-1')
  await verse.getByText('Meaning and explanation').click()
  await expect(verse).toContainText('He is the whole universe, and he pervades it.')
  await expect(verse).toContainText('The hymn opens with its largest claim')
  await expect(verse).toContainText('Written by Claude. Unreviewed.')
})

test('a tapped name is explained and leads to its own page', async ({ page }) => {
  await page.goto('./#/read/vsn-names-1')
  await page.locator('#vsn-names-1').getByRole('button', { name: 'viśvaṃ', exact: true }).click()
  const details = page.getByRole('dialog')
  await expect(details).toContainText('The world comes from him, rests in him')
  await details.getByRole('link', { name: 'Open this name' }).click()
  await expect(page).toHaveURL(/#\/name\/1$/)
  await expect(page.getByRole('heading', { level: 1, name: 'viśvam' })).toBeVisible()
  await page.getByRole('link', { name: 'Next name' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'viṣṇuḥ' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('The one who pervades everything.')
})

test('a name page says so when the open data has another word', async ({ page }) => {
  await page.goto('./#/name/409')
  await expect(page.getByRole('main')).toContainText('The open data has praṇavaḥ')
})

test('a number that is not a name leads back to the text', async ({ page }) => {
  await page.goto('./#/name/1001')
  await expect(page.getByRole('heading', { level: 1, name: 'Name not found' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go to the text' })).toBeVisible()
})
