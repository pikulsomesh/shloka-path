import { expect, test } from '@playwright/test'

/** The chanting of a long book. tools/audio/fetch.mjs must have put the clips into dist/audio. */
const CHAPTER = './#/book/devi-mahatmyam/1/11'

test('a chapter of a long book can be chanted from any verse, and says that nobody has checked it', async ({ page }) => {
  await page.goto(CHAPTER)
  const player = page.getByRole('region', { name: 'Chanting' })
  await expect(player).toContainText('Unreviewed. A computer voice made this chanting, and no person has checked it yet.')
  await page.getByRole('button', { name: 'Play from verse 9' }).click()
  await expect(page.locator('.block:has(.heard)')).toHaveCount(1)
  await expect(page.locator('.block:has(.heard)')).toContainText('sarvamaṅgalamāṅgalye')
  await player.getByRole('button', { name: 'Next verse' }).click()
  await expect(page.locator('.block.now')).toContainText('10')
  await player.getByRole('button', { name: 'Pause' }).click()
  await expect(player.getByRole('button', { name: 'Resume' })).toBeVisible()
})

test('the chanting goes on when the reader leaves, and the bar leads back to the verse', async ({ page }) => {
  await page.goto(CHAPTER)
  await page.getByRole('button', { name: 'Play from verse 9' }).click()
  await expect(page.locator('.block:has(.heard)')).toHaveCount(1)
  await page.goto('./#/settings')
  const bar = page.getByRole('region', { name: 'Playing' })
  await expect(bar.getByRole('link')).toContainText('Chapter 11, Verse 9')
  await bar.getByRole('link').click()
  await expect(page).toHaveURL(/devi-mahatmyam\/1\/11\/9$/)
  await expect(page.locator('.block:has(.heard)')).toHaveCount(1)
})

test('a chapter without chanting offers none', async ({ page }) => {
  await page.goto('./#/book/padma-purana/1/1')
  await expect(page.locator('.block').first()).toBeVisible()
  await expect(page.getByRole('region', { name: 'Chanting' })).toHaveCount(0)
})
