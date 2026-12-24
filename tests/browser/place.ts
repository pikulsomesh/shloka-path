import { expect, type Page } from '@playwright/test'

/** The line in the bar that says which verse is open. A phone on its side has no room for it, and there it must be hidden. */
export async function expectPlace(page: Page, text: string) {
  const place = page.locator('.where p[role=status]')
  await expect(place).toContainText(text)
  await expect(place).toBeVisible({ visible: page.viewportSize()!.height > 384 })
}
