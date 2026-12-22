import { expect, type Page } from '@playwright/test'
import { test } from './scroll'

/** Slows the real sound down, so that a word stays lit long enough to look at. */
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'playbackRate')!
    Object.defineProperty(HTMLMediaElement.prototype, 'playbackRate', {
      ...rate,
      set(value: number) { rate.set!.call(this, value / 4) },
    })
  }),
)

async function playVerse(page: Page, script: string) {
  await page.addInitScript((script) => localStorage.setItem('shloka-path-settings', JSON.stringify({ script })), script)
  await page.goto('./#/listen/vsn-names-2')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
}

for (const script of ['roman', 'devanagari', 'telugu']) {
  test(`words light up in turn, and a tapped word plays from there, in ${script}`, async ({ page }) => {
    await playVerse(page, script)
    const words = page.getByTitle('Play from here')
    const lit = page.locator('.heard')
    await expect(lit).toHaveText((await words.nth(0).textContent())!)
    await expect(lit).toHaveText((await words.nth(1).textContent())!)
    await words.nth(4).click()
    await expect(lit).toHaveText((await words.nth(4).textContent())!)
    await page.getByRole('button', { name: 'Pause' }).click()
    await words.nth(1).press('Enter')
    await expect(words.nth(1)).toBeFocused()
    await expect(lit).toHaveText((await words.nth(1).textContent())!)
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  })
}

test('nothing is lit or waiting for a tap when no sound is on', async ({ page }) => {
  await page.goto('./#/listen/vsn-names-2')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await expect(page.locator('.heard')).toHaveCount(0)
  await expect(page.getByTitle('Play from here')).toHaveCount(0)
})
