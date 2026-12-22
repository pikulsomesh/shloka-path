import { expect, test } from '@playwright/test'

/** The real chanting. tools/audio/fetch.mjs must have put the clips into dist/audio. */

test('the chanting of a verse plays, and says that the voice is a computer’s', async ({ page }) => {
  const asked: string[] = []
  page.on('response', (response) => {
    if (response.url().includes('/audio/') && response.ok()) asked.push(new URL(response.url()).pathname.split('/').pop()!)
  })
  await page.goto('./#/listen/vsn-names-1')
  await expect(page.getByText('The chanting has not been made yet.')).toHaveCount(0)
  await expect(page.locator('.notes')).toContainText('Chanted by a computer voice.')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.heard')).toHaveCount(1)
  expect(asked).toContain('vsn-names-1-1.mp3')
})
