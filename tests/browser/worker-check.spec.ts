import { expect, test } from '@playwright/test'

// Temporary: shows how far Firefox on Windows gets with saving the app. It is taken out again after one run.
test('shows how far saving gets', async ({ page, browserName, context }) => {
  test.skip(browserName !== 'firefox', 'Only Firefox is in question.')
  test.setTimeout(200_000)
  page.on('console', (message) => console.log('console', message.type(), message.text()))
  page.on('requestfailed', (request) => console.log('failed', request.url(), request.failure()?.errorText))
  context.on('response', (response) => response.status() >= 400 && console.log(response.status(), response.url()))
  await page.goto('./')
  const direct = await page.evaluate(async () => {
    const start = performance.now()
    const cache = await caches.open('trial')
    for (let n = 0; n < 50; n++) await cache.put(`/trial-${n}`, new Response(new Uint8Array(20_000)))
    const wrote = performance.now() - start
    await caches.delete('trial')
    return `50 files written by the page in ${Math.round(wrote)} ms`
  })
  console.log(direct)
  let ready = false
  for (let n = 0; n < 30 && !ready; n++) {
    const state = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration()
      const counts: Record<string, number> = {}
      for (const name of await caches.keys()) counts[name] = (await (await caches.open(name)).keys()).length
      return {
        installing: registration?.installing?.state,
        waiting: registration?.waiting?.state,
        active: registration?.active?.state,
        controlled: !!navigator.serviceWorker.controller,
        offline: document.querySelector('main')?.getAttribute('data-offline'),
        counts,
      }
    }).catch((error) => String(error))
    console.log(n * 5, 's', JSON.stringify(state))
    ready = typeof state === 'object' && state.offline === 'ready'
    if (!ready) await page.waitForTimeout(5_000)
  }
  if (!ready) {
    console.log(await page.evaluate(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => `registered ${r.scope}`, String)))
  }
  expect(ready).toBe(true)
})
