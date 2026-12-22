import { expect, test } from '@playwright/test'

test('sync is offered, and nothing outside this site is contacted until it is chosen', async ({ page, baseURL }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(new URL(baseURL!).origin)) outside.push(request.url())
  })
  await page.goto('./#/settings')
  await expect(page.getByRole('button', { name: 'Set up sync' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(outside).toEqual([])
})
