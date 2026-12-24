import { expect, type Locator, type Page } from '@playwright/test'
import { tapWhenStill } from './taps'

/** Chooses in the panel behind "Aa", by the names people see there, and closes it. */
export async function pick(page: Page, bar: Locator, { language, letters }: { language?: string; letters?: string }) {
  await bar.locator('.aa').last().click()
  const panel = page.locator('dialog[open]')
  if (language) await panel.locator('.tiles').first().getByRole('button', { name: language, exact: true }).click()
  if (letters) {
    const more = panel.locator('details')
    if ((await more.getAttribute('open')) === null) await more.locator('summary').click()
    await tapWhenStill(more.getByRole('button', { name: letters, exact: true }))
  }
  await panel.locator('.filled').click()
  await expect(panel).toHaveCount(0)
}
