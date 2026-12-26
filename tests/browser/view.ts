import type { Page } from '@playwright/test'

/** Chooses how the verses are written on the long page. On a phone the choices are a list. */
export async function chooseView(page: Page, name: string) {
  const list = page.getByRole('combobox', { name: 'View' })
  const button = page.locator('.views').getByRole('radio', { name })
  await list.or(button).first().waitFor()
  await ((await list.count()) ? list.selectOption({ label: name }) : button.check())
}
