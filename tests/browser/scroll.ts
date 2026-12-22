import { test as base } from '@playwright/test'

/** For tests of the long page. Reading opens in pages of one verse unless something else was chosen. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      const saved = JSON.parse(localStorage.getItem('shloka-path-settings') ?? '{}')
      localStorage.setItem('shloka-path-settings', JSON.stringify({ pages: 'scroll', ...saved }))
    })
    await use(context)
  },
})
