import { expect, test } from '@playwright/test'

const VERSE = 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥ ४७ ॥'
/** The first word with its hyphens. Where they fall can change as more texts are published. */
const BROKEN = /karma\S*-\S*kāraste/

test('a pasted verse is shown with breaks, kept, and deleted', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByText('All texts', { exact: true }).click()
  await page.getByRole('link', { name: 'Read your own verse' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Read' })).toHaveAttribute('aria-current', 'true')
  const box = page.getByLabel('Paste a verse')
  await page.getByRole('button', { name: 'Show the verse' }).click()
  await expect(page.getByRole('alert')).toHaveText('Paste a verse first.')
  await box.fill(VERSE)
  await page.getByRole('button', { name: 'Show the verse' }).click()

  const verse = page.getByRole('region', { name: 'Your verse' })
  await expect(verse).toBeFocused()
  await expect(verse).toContainText('Unreviewed')
  await expect(verse).toContainText(BROKEN)
  await expect(verse).toContainText('anuṣṭubh (śloka). Every line fits.')
  await page.getByRole('radio', { name: 'As printed' }).check()
  await expect(verse).toContainText('karmaṇyevādhikāraste')
  // A report would put the learner's text on a public website.
  await verse.getByRole('button', { name: 'phaleṣu' }).click()
  await expect(page.getByRole('dialog')).toContainText('phaleṣu')
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(0)
  await page.keyboard.press('Escape')

  expect(page.url()).toMatch(/#\/my-verses\/[0-9a-f]{8}$/)
  await page.reload()
  await expect(verse).toContainText(BROKEN)
  await page.getByRole('button', { name: 'Delete this text' }).click()
  await expect(page.getByRole('main').getByRole('status')).toContainText('Deleted.')
  await page.getByRole('button', { name: 'Put it back' }).click()
  await expect(verse).toContainText(BROKEN)
  await page.getByRole('button', { name: 'Delete this text' }).click()
  await page.reload()
  await expect(box).toBeVisible()
  await expect(page.getByText('Saved on this device')).toBeHidden()
})

test('a pasted verse is never sent anywhere', async ({ page, baseURL }) => {
  const sent: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith(new URL(baseURL!).origin) || request.method() !== 'GET') sent.push(request.url())
  })
  await page.goto('./#/my-verses')
  await page.getByLabel('Paste a verse').fill(VERSE)
  await page.getByRole('button', { name: 'Show the verse' }).click()
  await expect(page.getByRole('region', { name: 'Your verse' })).toContainText(BROKEN)
  expect(sent).toEqual([])
})

test('a long verse fits a narrow phone with the largest text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ size: 'huge' })))
  await page.goto('./#/my-verses')
  await page.getByLabel('Paste a verse').fill('yā brahmācyutaśaṅkaraprabhṛtibhirdevaiḥ sadā vanditā')
  await page.getByRole('button', { name: 'Show the verse' }).click()
  for (const view of ['Easy to say', 'As printed']) {
    await page.getByRole('radio', { name: view }).check()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), view).toBeLessThanOrEqual(0)
  }
})

test('Delete my data removes pasted verses too', async ({ page }) => {
  await page.goto('./#/my-verses')
  await page.getByLabel('Paste a verse').fill(VERSE)
  await page.getByRole('button', { name: 'Show the verse' }).click()
  await expect(page.getByRole('region', { name: 'Your verse' })).toContainText(BROKEN)
  await page.goto('./#/settings')
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await expect(page.getByRole('group', { name: 'Delete my data' })).toContainText('the verses you pasted')
  await page.getByRole('button', { name: 'Delete it all' }).click()
  await expect(page.getByText('Your progress was deleted.')).toBeVisible()
  await page.goto('./#/my-verses')
  await expect(page.getByLabel('Paste a verse')).toBeVisible()
  await expect(page.getByText('Saved on this device')).toBeHidden()
})

test('pasted web code shows as plain letters and never runs', async ({ page }) => {
  const ran: string[] = []
  page.on('dialog', (dialog) => { ran.push(dialog.message()); void dialog.dismiss() })
  const attacks = [
    'rāma <img src="x" onerror="window.ran = true"> rāma',
    '<svg onload="window.ran = true"></svg> rāma',
    `${VERSE}\n<img src=x onerror=window.ran=true>`,
    'rāma\u003Ciframe srcdoc="<script>parent.ran = true</script>">',
    '&lt;img src=x onerror=window.ran=true&gt; rāma',
  ]
  for (const attack of attacks) {
    await page.goto('./#/my-verses')
    await page.getByLabel('Paste a verse').fill(attack)
    await page.getByRole('button', { name: 'Show the verse' }).click()
    const verse = page.getByRole('region', { name: 'Your verse' })
    await expect(verse).toContainText(/rāma|kāraste/)
    for (const view of ['As printed', 'Easy to say']) {
      await page.getByRole('radio', { name: view }).check()
      await expect(verse.locator('img, svg, iframe, script, [onerror], [onload]')).toHaveCount(0)
    }
    await page.goto('./#/my-verses')
    await expect(page.getByText('Saved on this device')).toBeVisible()
    await expect(page.locator('main').locator('img, svg, iframe, script, [onerror], [onload]')).toHaveCount(0)
  }
  // A failed picture reports its error a moment later.
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => 'ran' in window)).toBe(false)
  expect(ran).toEqual([])
})
