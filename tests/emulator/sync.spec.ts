import { devices, expect, test, type Browser, type Page } from '@playwright/test'

test.describe.configure({ mode: 'parallel' })

const { viewport, userAgent, isMobile, hasTouch } = devices['Pixel 7']
const phoneSize = { viewport, userAgent, isMobile, hasTouch }

/** Each test uses its own Google account, so that the tests can run side by side. */
async function open(browser: Browser, account: string, options = {}): Promise<Page> {
  const context = await browser.newContext(options)
  await context.addInitScript((name) => {
    if (!localStorage.getItem('sync-test-account')) localStorage.setItem('sync-test-account', name)
  }, account)
  return context.newPage()
}

/** The account panel, which opens from the top of every page. */
async function openAccount(page: Page) {
  await page.goto('./#/settings')
  if (!(await page.getByRole('dialog').isVisible())) await page.getByRole('banner').getByRole('button', { name: /^(Signed in|Not synced)$/ }).click()
}

/** One tap signs in, and the panel stays open to say so. */
async function signIn(page: Page) {
  await page.goto('./#/settings')
  await page.getByRole('banner').getByRole('button', { name: 'Sign in' }).click()
}

const synced = (page: Page) => expect(page.getByTestId('synced')).toBeVisible()

/** Finishes the first step of a verse. */
async function practise(page: Page, verse: number) {
  await page.goto(`./#/practise/vsn-names-${verse}`)
  await page.getByRole('button', { name: /^I have (read|heard) it$/ }).click()
  await expect(page.getByRole('button', { name: /In pieces/ })).toHaveAttribute('aria-current', 'step')
}

const isDone = async (page: Page, verse: number) => {
  await page.goto(`./#/practise/vsn-names-${verse}`)
  await expect(page.getByRole('button', { name: /In pieces/ })).toHaveAttribute('aria-current', 'step')
}

async function syncNow(page: Page) {
  await openAccount(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-sync')!).syncedAt as number)
  await synced(page)
  const before = await saved()
  await page.getByRole('button', { name: 'Sync now' }).click()
  await expect.poll(saved).toBeGreaterThan(before)
}

test('practice on the phone appears on the laptop, and offline work on both is combined', async ({ browser }) => {
  const phone = await open(browser, 'both', phoneSize)
  const laptop = await open(browser, 'both')
  await phone.goto('./')
  await practise(phone, 1)
  await signIn(phone)
  await synced(phone)
  await signIn(laptop)
  await synced(laptop)
  await isDone(laptop, 1)

  await phone.context().setOffline(true)
  await laptop.context().setOffline(true)
  await practise(phone, 2)
  await practise(laptop, 3)
  await phone.context().setOffline(false)
  await laptop.context().setOffline(false)
  await syncNow(phone)
  await syncNow(laptop)
  await syncNow(phone)
  await isDone(phone, 3)
  await isDone(laptop, 2)

  // It carries on by itself after the app is opened again.
  await laptop.reload()
  await openAccount(laptop)
  await synced(laptop)
  expect(await laptop.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('one tap at the top of any page signs in, and sign out is one tap away', async ({ browser }) => {
  const page = await open(browser, 'header', phoneSize)
  await page.goto('./#/read')
  await page.getByRole('banner').getByRole('button', { name: 'Sign in' }).click()
  const panel = page.getByRole('dialog', { name: 'Your account' })
  await expect(panel).toContainText('Signed in as header@example.com.')
  await expect(panel).toContainText('Last synced')
  await panel.getByRole('button', { name: 'Close' }).click()
  await page.reload()
  await page.getByRole('banner').getByRole('button', { name: 'Signed in' }).click()
  await expect(panel).toContainText('Last synced')
  // A sync that fails is said in words, and goes away once it works again.
  await page.context().setOffline(true)
  await panel.getByRole('button', { name: 'Sync now' }).click()
  await expect(panel).toContainText('No connection.')
  await panel.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('banner').getByRole('button', { name: 'Not synced' }).click()
  await page.context().setOffline(false)
  await panel.getByRole('button', { name: 'Sync now' }).click()
  await expect(panel).not.toContainText('No connection.')
  await panel.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('banner').getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('a new step is sent without being asked', async ({ browser }) => {
  const phone = await open(browser, 'alone', phoneSize)
  await signIn(phone)
  await synced(phone)
  const written = phone.waitForRequest((request) => request.url().includes(':commit') && !!request.postData()?.includes('vsn-names-4'))
  await practise(phone, 4)
  await written
})

/** Opens a page as if the app had just been started. */
async function openAt(page: Page, address: string) {
  await page.goto(`./#/${address}`)
  await page.reload()
}

test('favourites, playlists, places and Ekadashi choices follow the learner, and notes do not', async ({ browser }) => {
  test.slow()
  const phone = await open(browser, 'keeper', phoneSize)
  const laptop = await open(browser, 'keeper')
  // What each device had before sync is combined.
  await phone.goto('./#/read/vsn-names-7')
  await phone.locator('#vsn-names-7').getByRole('button', { name: 'Favourite' }).click()
  await phone.goto('./#/verse/vsn-names-7')
  await phone.getByRole('main').getByRole('button', { name: 'Note', exact: true }).click()
  await phone.keyboard.type('private words')
  await laptop.goto('./#/read/vsn-names-9')
  await laptop.locator('#vsn-names-9').getByRole('button', { name: 'Favourite' }).click()
  await signIn(phone)
  await synced(phone)
  await signIn(laptop)
  await synced(laptop)
  await syncNow(laptop)
  await syncNow(phone)
  for (const page of [phone, laptop]) {
    await openAt(page, 'saved')
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
  }
  await expect(phone.getByText('private words')).toBeVisible()
  await expect(laptop.getByText('private words')).toHaveCount(0)

  // A change made after signing in is sent without being asked.
  await phone.goto('./#/listen/now')
  const written = phone.waitForRequest((request) => request.url().includes(':commit') && !!request.postData()?.includes('My list 1'))
  await phone.evaluate(() => {
    const key = 'shloka-path.player'
    const list = { id: 'own-1', name: 'My list 1', parts: [{ from: 'vsn-names-1', to: 'vsn-names-3' }], how: {} }
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? '{}'), kind: 'list', list: 'own-1', lists: [list] }))
    dispatchEvent(new Event('shloka-path-changed'))
  })
  await written
  // The laptop is closed meanwhile, or it could receive the place before the text is open there.
  await laptop.goto('about:blank')
  await openAt(phone, 'ekadashi-day')
  await phone.getByRole('radio', { name: 'Vaishnava' }).check({ force: true })
  await openAt(phone, 'read/vsn-names-42')
  await expect(phone.locator('#vsn-names-42')).toBeInViewport()
  await phone.mouse.move(100, 400)
  await phone.mouse.wheel(0, 30)
  await expect.poll(() => phone.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-reading-place') ?? 'null')?.id)).toMatch(/vsn-names-4[23]/)
  await syncNow(phone)

  // The laptop is opened on the text. It offers the place, and does not move the page by itself.
  await laptop.goto('./#/read/vsn-names-2')
  const offer = laptop.getByText(/On another device: Verse 4[23]/)
  await expect(offer).toBeVisible({ timeout: 15_000 })
  await expect(laptop.locator('#vsn-names-2')).toBeInViewport()
  const [, offered] = (await offer.textContent())!.match(/Verse (\d+)/)!
  await laptop.getByRole('button', { name: 'Go there' }).click()
  await expect(laptop.locator(`#vsn-names-${offered}`)).toBeInViewport()
  await expect(offer).toBeHidden()

  await openAt(laptop, 'listen/now')
  expect(await laptop.evaluate(() => JSON.parse(localStorage.getItem('shloka-path.player')!).lists[0].name)).toBe('My list 1')
  expect(await laptop.evaluate(() => localStorage.getItem('shloka-path-ekadashi-keeps'))).toBe('vaishnava')
  // Taking off a favourite reaches the other device too.
  await openAt(laptop, 'saved')
  await laptop.getByRole('main').getByRole('listitem').filter({ hasText: 'Verse 9' }).getByRole('button', { name: 'Favourite' }).click()
  // A sync that was already running when the button was pressed may not hold the change yet.
  await expect(async () => {
    await syncNow(laptop)
    await syncNow(phone)
    await openAt(phone, 'saved')
    await expect(phone.getByRole('main').getByRole('listitem')).toHaveCount(1, { timeout: 2_000 })
  }).toPass()
  await expect(phone.getByText('private words')).toBeVisible()
})

test('deleting the account removes the synced copy, keeps this device, and signs the other one out', async ({ browser, request }) => {
  const phone = await open(browser, 'leaver', phoneSize)
  const laptop = await open(browser, 'leaver')
  await phone.goto('./')
  await practise(phone, 1)
  await signIn(phone)
  await synced(phone)
  await signIn(laptop)
  await synced(laptop)
  const uid = await phone.evaluate(() => JSON.parse(localStorage.getItem('shloka-path-sync')!).uid as string)
  const records = async (path: string) => {
    const url = `http://127.0.0.1:8085/v1/projects/demo-shloka-path/databases/(default)/documents/users/${uid}${path}`
    const answer = await request.get(url, { headers: { Authorization: 'Bearer owner' } })
    return { status: answer.status(), body: await answer.json() }
  }
  expect((await records('')).status).toBe(200)
  expect((await records('/history')).body.documents).toHaveLength(1)
  expect(JSON.stringify([await records(''), await records('/history')])).not.toContain('@example.com')

  await phone.getByRole('button', { name: 'Delete my account' }).click()
  await phone.getByRole('button', { name: 'Delete my account now' }).click()
  await expect(phone.getByText('Your account and your synced progress were deleted.')).toBeVisible()
  expect((await records('')).status).toBe(404)
  expect((await records('/history')).body.documents).toBeUndefined()
  await isDone(phone, 1)

  await laptop.getByRole('button', { name: 'Sync now' }).click()
  await expect(laptop.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  await isDone(laptop, 1)
  expect((await records('')).status).toBe(404)
})

test('a different account is not given this device’s progress without asking', async ({ browser }) => {
  const laptop = await open(browser, 'first')
  await laptop.goto('./')
  await practise(laptop, 1)
  await signIn(laptop)
  await synced(laptop)
  await laptop.getByRole('button', { name: 'Sign out' }).click()
  await laptop.evaluate(() => localStorage.setItem('sync-test-account', 'second'))
  await laptop.getByRole('button', { name: 'Sign in with Google' }).click()
  await expect(laptop.getByText('was last synced with a different account')).toBeVisible()
  await laptop.getByRole('button', { name: 'No, sign out' }).click()
  await expect(laptop.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()

  const other = await open(browser, 'second')
  await signIn(other)
  await synced(other)
  await other.goto('./#/practise/vsn-names-1')
  await expect(other.getByRole('button', { name: 'I have heard it' })).toBeVisible()
})

test('the place in the thousand names travels from the phone to the laptop', async ({ browser }) => {
  const phone = await open(browser, 'offering', phoneSize)
  const laptop = await open(browser, 'offering')
  await signIn(phone)
  await synced(phone)
  await phone.goto('./#/offering/say')
  for (let i = 0; i < 4; i++) await phone.getByRole('button', { name: 'Next name' }).tap()
  await phone.getByRole('link', { name: 'Close' }).click()
  await expect(phone.getByRole('link', { name: 'Continue from name 5' })).toBeVisible()
  await syncNow(phone)
  await signIn(laptop)
  await synced(laptop)
  await laptop.goto('./#/offering')
  await expect(laptop.getByRole('link', { name: 'Continue from name 5' })).toBeVisible()
})

test('a vow and a script lesson travel, a part read on both counts once, and deleting reaches the other device', async ({ browser }) => {
  test.slow()
  const phone = await open(browser, 'vow-keeper', phoneSize)
  const laptop = await open(browser, 'vow-keeper')
  for (const page of [phone, laptop]) {
    await signIn(page)
    await synced(page)
  }
  await phone.goto('./#/vow')
  await phone.getByRole('combobox', { name: 'Text' }).selectOption({ label: 'Śrī Pañcāyudha Stotram' })
  await phone.getByLabel('Number of days').fill('2')
  await phone.getByRole('button', { name: 'Begin' }).click()
  await phone.goto('./#/learn-script/odia/rama')
  const round = phone.getByRole('group', { name: /How is this read|Which one is this|Which name is this/ })
  const onward = phone.getByRole('button', { name: /^(Next|Finish)$/ })
  for (let more = true; more; ) {
    await round.getByRole('button').first().click()
    more = (await onward.textContent()) === 'Next'
    await onward.click()
  }
  await syncNow(phone)
  await syncNow(laptop)
  await laptop.goto('./#/learn-script/odia')
  await expect(laptop.getByRole('link', { name: 'Continue: Lesson 2' })).toBeVisible()

  // Both read the first part, the phone without a connection.
  await phone.context().setOffline(true)
  for (const page of [phone, laptop]) {
    await page.goto('./#/vow/read')
    await page.getByRole('button', { name: 'I have read this' }).click()
    await expect(page.getByText('Today’s reading is done.')).toBeVisible()
  }
  await phone.context().setOffline(false)
  await syncNow(phone)
  await syncNow(laptop)
  await syncNow(phone)
  for (const page of [phone, laptop]) {
    await page.goto('./#/vow')
    await expect(page.getByText('1 of 2 parts done.')).toBeVisible()
  }

  await phone.goto('./#/settings/data')
  await phone.getByRole('button', { name: 'Delete my data' }).click()
  await phone.getByRole('button', { name: 'Delete it all' }).click()
  await expect(phone.getByText('Your progress was deleted.')).toBeVisible()
  await syncNow(phone)
  await syncNow(laptop)
  for (const page of [phone, laptop]) {
    await page.goto('./#/vow')
    await expect(page.getByRole('button', { name: 'Begin' })).toBeVisible()
    await page.goto('./#/learn-script/odia')
    await expect(page.getByRole('link', { name: 'Start: Lesson 1' })).toBeVisible()
  }
})
