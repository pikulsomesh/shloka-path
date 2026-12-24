import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test('a learner finds the course, finishes a lesson and continues later', async ({ page }) => {
  await page.goto('./#/practise')
  await page.getByRole('link', { name: 'Sounds and rhythm' }).click()
  await page.getByRole('link', { name: 'Start: Long and short vowels' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Long and short vowels' })).toBeVisible()
  const question = page.getByRole('group', { name: /hold the first vowel/ })
  await question.getByRole('button', { name: 'karaṇam' }).click()
  await expect(question.getByRole('status')).toContainText('Not this one')
  await question.getByRole('button', { name: 'kāraṇam' }).click()
  await expect(question.getByRole('status')).toContainText('Yes. Its first vowel is ā')
  await page.getByRole('link', { name: 'Next: Plain and breathy consonants' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Plain and breathy consonants' })).toBeInViewport()
  await expect(page).toHaveTitle(/^Plain and breathy consonants/)
  await page.goto('./#/sounds')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Continue: Plain and breathy consonants' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Long and short vowels.*Done/ })).toBeVisible()
})

test('the beat of a verse plays, marks each syllable and can be stopped', async ({ page }) => {
  await page.goto('./#/sounds/verse-beat')
  const now = page.locator('li.now')
  await expect(page.getByRole('heading', { name: 'Verse 1', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Play the beat' }).click()
  await expect(now).toContainText('viś')
  await expect(now).toContainText('vaṃ')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(now).toHaveCount(0)
  await page.getByRole('button', { name: 'Another verse' }).click()
  await expect(page.getByRole('heading', { name: 'Verse 2', exact: true })).toBeVisible()
})

/** Taps the whole verse. The moments are set by hand, so that a busy machine cannot change the rhythm. */
const tapVerse = (page: Page, rushed: number[] = []) =>
  page.evaluate((rushed) => {
    const pad = document.querySelector('button[aria-describedby=tap-help]')!
    let at = 1000
    document.querySelectorAll('li:has(.mark)').forEach((syllable, i) => {
      const event = new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, button: 0 })
      Object.defineProperty(event, 'timeStamp', { value: at })
      pad.dispatchEvent(event)
      at += syllable.classList.contains('heavy') && !rushed.includes(i) ? 600 : 300
    })
  }, rushed)

test('a learner taps a verse and sees which heavy syllables were rushed', async ({ page }) => {
  await page.goto('./#/sounds/verse-beat')
  await page.getByRole('button', { name: 'Tap it yourself' }).click()
  const pad = page.getByRole('button', { name: /^(Tap to begin|Tap|Finished)$/ })
  const result = page.getByRole('status').filter({ hasText: /Hold these|Well kept/ })
  await expect(pad).toBeInViewport({ ratio: 0.99 }) // All of it, give or take a fraction of a pixel.
  await expect(page.locator('li.now')).toContainText('viś')
  await pad.click()
  await expect(page.locator('li.now')).toContainText('vaṃ')
  await page.getByRole('button', { name: 'Start again' }).click()
  await tapVerse(page, [1])
  await expect(result).toHaveText('Hold these longer: vaṃ')
  await expect(page.locator('li.rushed')).toHaveCount(1)
  await expect(page.locator('li.rushed')).toContainText('heavy, rushed')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  // One tap too many leaves the result alone.
  await pad.dispatchEvent('pointerdown', { isPrimary: true, button: 0 })
  await expect(result).toBeVisible()
  await page.getByRole('button', { name: 'Start again' }).click()
  await expect(page.locator('li.rushed')).toHaveCount(0)
  await tapVerse(page)
  await expect(result).toContainText('Well kept.')
  await page.getByRole('button', { name: 'Another verse' }).click()
  await expect(result).toHaveCount(0)
  await expect(page.locator('li.now')).toHaveCount(1)
  await page.getByRole('button', { name: 'Play the beat' }).click()
  await expect(pad).toHaveCount(0)
})

test('a verse can be tapped with the keyboard alone, and a held key counts once', async ({ page }) => {
  await page.goto('./#/sounds/verse-beat')
  await page.getByRole('button', { name: 'Tap it yourself' }).press('Enter')
  const pad = page.getByRole('button', { name: /^(Tap to begin|Tap|Finished)$/ })
  await expect(pad).toBeFocused()
  await page.keyboard.down('Space')
  await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  await expect(page.locator('li.now')).toContainText('vaṃ')
  for (let i = 1; i < 32; i++) await page.keyboard.press(i % 2 ? 'Enter' : 'Space')
  await expect(pad).toHaveText('Finished')
  await expect(pad).toBeFocused()
  await page.getByRole('button', { name: 'Start again' }).press('Space')
  await expect(pad).toBeFocused()
  await expect(pad).toContainText('Tap to begin')
})

test('a change opens the word in its verse', async ({ page }) => {
  await page.goto('./#/sounds/why-h-changes')
  await page.getByRole('link', { name: /viṣṇurvaṣaṭkāraḥ/ }).click()
  await expect(page.getByRole('dialog')).toContainText('vaṣaṭkāraḥ')
})

test('Delete my data forgets the finished lessons', async ({ page }) => {
  await page.goto('./#/sounds/long-and-short')
  await page.getByRole('link', { name: /^Next:/ }).click()
  await page.goto('./#/settings/data')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/sounds')
  await expect(page.getByRole('link', { name: 'Start: Long and short vowels' })).toBeVisible()
})
