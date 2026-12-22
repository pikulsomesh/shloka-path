import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

test('a theme is found from Read, and each name leads to its verse and its page', async ({ page }) => {
  await page.goto('./#/read')
  await page.getByRole('link', { name: 'Names by theme' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Names by theme' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await page.getByRole('link', { name: /^Avatars/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Avatars' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The Fish' })).toBeVisible()
  await expect(page.getByRole('link', { name: /mahāśṛṅgaḥ/ })).toHaveAttribute('href', /^#\/(name|read\/vsn-names-57)\/536$/)
  await page.getByRole('link', { name: 'Name 536, in verse' }).click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'mahāśṛṅgaḥ' })).toBeVisible()
})

test('a repeated name shows how the commentary explains each one', async ({ page }) => {
  await page.goto('./#/names')
  await page.getByRole('link', { name: /^Names that repeat/ }).click()
  await page.locator('summary').filter({ hasText: 'viṣṇuḥ' }).first().click()
  const vishnu = page.locator('#same-2')
  await expect(vishnu.getByRole('heading')).toHaveCount(3)
  await expect(vishnu).toContainText('traverses this Universe by three steps')
})

test('a tapped name leads to its themes and to its other places', async ({ page }) => {
  await page.goto('./#/read/vsn-names-28/258')
  const details = page.getByRole('dialog')
  await expect(details.getByRole('link', { name: 'Avatars' })).toHaveAttribute('href', '#/names/avatars')
  await details.getByRole('link', { name: 'Also names 2, 657' }).click()
  await expect(page.locator('#same-2')).toHaveAttribute('open')
  await expect(page.locator('#same-2')).toBeInViewport()
})

test('going from one theme to another starts at the top', async ({ page }) => {
  await page.goto('./#/names/creation')
  await expect(page.getByRole('heading', { level: 1, name: 'Creation and dissolution' })).toBeVisible()
  await page.evaluate(() => scrollTo(0, 2000))
  await page.evaluate(() => (location.hash = '#/names/self'))
  await expect(page.getByRole('heading', { level: 1, name: 'The Supreme Self' })).toBeInViewport()
})

test('two commentaries stand side by side, and a name shows them on its own page', async ({ page }) => {
  await page.goto('./#/names')
  await page.getByRole('link', { name: /^Two commentaries/ }).click()
  await expect(page.getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await expect(page.getByText('As Rāma, he shone all the more when he married Sītā.')).toBeVisible()
  await page.getByRole('link', { name: 'parameśvaraḥ' }).click()
  await expect(page.getByRole('heading', { name: 'Explained in two ways' })).toBeVisible()
  await expect(page.getByRole('main').getByText('He is the supreme Lord, the same in all beings.')).toBeVisible()
  await page.goto('./#/name/3')
  await expect(page.getByRole('heading', { level: 1, name: 'vaṣaṭkāraḥ' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Explained in two ways' })).toHaveCount(0)
})

test('a name of Lalitā leads to her themes, never to Viṣṇu’s, and to its own page', async ({ page }) => {
  await page.goto('./#/read/lsn-names-1/1')
  const details = page.getByRole('dialog')
  await expect(details).toContainText('Name 1')
  await expect(details).toContainText('Unreviewed')
  const themes = details.locator('p', { hasText: /^\s*Themes?:/ }).getByRole('link')
  await expect(themes.first()).toBeVisible()
  for (const link of await themes.all()) expect(await link.getAttribute('href')).toMatch(/^#\/names\/lsn\/[a-z]+$/)
  await expect(details.getByRole('link', { name: 'Repeat it 108 times' })).toHaveCount(0)
  await details.getByRole('link', { name: 'Open this name' }).click()
  await expect(page).toHaveURL(/#\/name\/lsn\/1$/)
  await expect(page.getByRole('heading', { level: 1, name: 'śrīmātā' })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('Lalitā Sahasranāma')
  await page.getByRole('link', { name: 'Next name' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'śrīmahārājñī' })).toBeVisible()
})

test('the names of Lalitā have themes of their own', async ({ page }) => {
  await page.goto('./#/names')
  await page.getByRole('link', { name: /^The names of Lalitā/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'The names of Lalitā' })).toBeVisible()
  await expect(page.getByText('The thousand names of Lalitā, grouped')).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Names that repeat/ })).toHaveCount(0)
  await page.getByRole('link', { name: /^Victory in battle/ }).click()
  await expect(page.getByRole('heading', { name: 'The war with Bhaṇḍa' })).toBeVisible()
  await expect(page.getByRole('link', { name: /bhaṇḍāsuravadhodyuktaśaktisenāsamanvitā/ })).toHaveAttribute('href', '#/name/lsn/65')
  await expect(page.getByRole('link', { name: 'Name 65, in verse' })).toHaveAttribute('href', '#/read/lsn-names-24/65')
  await page.getByRole('link', { name: 'All themes' }).click()
  await page.getByRole('link', { name: /^The names of Viṣṇu/ }).click()
  await expect(page.getByRole('link', { name: /^Avatars/ })).toBeVisible()
})

test('five questions are asked gently, and a missed name comes back', async ({ page }) => {
  const { kinds } = JSON.parse(readFileSync('content/questions/vsn.json', 'utf8')) as { kinds: { names: number[] }[] }
  const names = JSON.parse(readFileSync('content/texts/vsn/names.data.json', 'utf8')) as { n: number; roman: string; meaning: string }[]
  const pool = kinds.flatMap((kind) => kind.names).map((n) => names[n - 1]!)

  await page.goto('./#/names')
  await page.getByRole('link', { name: /^Five gentle questions/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Five gentle questions' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Unreviewed' })).toBeVisible()
  const round = page.locator('.round')

  /** Answers one question, and says which name it was about. */
  const answer = async (rightly: boolean): Promise<string> => {
    const asked = (await round.locator('.ask').innerText()).trim()
    const options = await round.locator('.options button').allInnerTexts()
    expect(options).toHaveLength(3)
    const toMeaning = await round.getByText('What does this name mean?').isVisible()
    const right = pool.filter(({ roman, meaning }) => (toMeaning ? roman === asked && options.includes(meaning) : meaning === asked && options.includes(roman)))
    expect(right.length, asked).toBeGreaterThan(0)
    const expected = toMeaning ? right[0]!.meaning : right[0]!.roman
    const choice = rightly ? expected : options.find((option) => option !== expected)!
    await round.getByRole('button', { name: choice, exact: true }).click()
    await expect(round.getByRole('status')).toContainText(rightly ? 'Yes.' : `Not this one. It is “${expected}”.`)
    return right[0]!.roman
  }

  const missed = await answer(false)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.locator('#name-question')).toBeFocused()
  for (let i = 2; i <= 5; i++) {
    await expect(round.getByText(`${i} of 5`)).toBeVisible()
    await answer(true)
    await page.getByRole('button', { name: i === 5 ? 'Finish' : 'Next' }).click()
  }
  const list = page.getByRole('main').getByRole('listitem')
  await expect(list).toHaveCount(5)
  await expect(list.filter({ hasText: missed })).toHaveCount(1)
  await expect(page.getByText('Any that you missed come back in the next five.')).toBeVisible()

  await page.getByRole('button', { name: 'Five more' }).click()
  const seen: string[] = []
  for (let i = 1; i <= 5; i++) {
    seen.push(await answer(true))
    await page.getByRole('button', { name: i === 5 ? 'Finish' : 'Next' }).click()
  }
  expect(seen).toContain(missed)
  await expect(page.getByText('Any that you missed')).toHaveCount(0)
})

test('the questions can be asked in Hindi', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shloka-path-settings', JSON.stringify({ meanings: 'hi' })))
  await page.goto('./#/names/questions')
  await expect(page.locator('.round .translated[lang="hi"]').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Unreviewed translation' })).toBeVisible()
})

test('a word with the same sound change twice opens, and the change is said once', async ({ page }) => {
  await page.goto('./#/name/lsn/249')
  await expect(page.getByRole('heading', { level: 1, name: 'pañcapretāsanāsīnā' })).toBeVisible()
  await expect(page.getByRole('main').getByText('Inside the word:')).toHaveCount(1)
})
