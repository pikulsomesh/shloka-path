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

async function signIn(page: Page) {
  await page.goto('./#/settings')
  await page.getByRole('button', { name: 'Set up sync' }).click()
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
}

const synced = (page: Page) => expect(page.getByTestId('synced')).toBeVisible()

/** Finishes the first step of a verse. */
async function practise(page: Page, verse: number) {
  await page.goto(`./#/practise/vsn-names-${verse}`)
  await page.getByRole('button', { name: 'I have read it' }).click()
  await expect(page.getByRole('button', { name: /In pieces/ })).toHaveAttribute('aria-current', 'step')
}

const isDone = async (page: Page, verse: number) => {
  await page.goto(`./#/practise/vsn-names-${verse}`)
  await expect(page.getByRole('button', { name: /In pieces/ })).toHaveAttribute('aria-current', 'step')
}

async function syncNow(page: Page) {
  await page.goto('./#/settings')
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
  await laptop.goto('./#/settings')
  await synced(laptop)
  expect(await laptop.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('a new step is sent without being asked', async ({ browser }) => {
  const phone = await open(browser, 'alone', phoneSize)
  await signIn(phone)
  await synced(phone)
  const written = phone.waitForRequest((request) => request.url().includes(':commit') && !!request.postData()?.includes('vsn-names-4'))
  await practise(phone, 4)
  await written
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
  await expect(other.getByRole('button', { name: 'I have read it' })).toBeVisible()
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
