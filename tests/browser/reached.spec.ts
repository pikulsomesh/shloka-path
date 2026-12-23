import { expect, test, type Page } from '@playwright/test'
import { pick } from './letters'

type Event = { day: string; kind: string; [field: string]: unknown }

/** Brings in a practice history the way a learner would, from a file. */
async function withHistory(page: Page, events: Event[]) {
  await page.goto('./#/settings/data')
  const file = {
    format: 'shloka-path-progress', version: 1, clearedAt: 0, settings: {},
    events: events.map((event, i) => ({ id: `e${i}`, at: Date.parse(`${event.day}T08:00:00`) + i, ...event })),
  }
  await page.getByLabel('Progress file', { exact: true }).setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await expect(page.getByText(/^Imported\./)).toBeVisible()
}

const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true })

test('a new learner is shown where to start', async ({ page }) => {
  await page.goto('./#/progress')
  await expect(page.getByRole('heading', { name: 'How far you have come', level: 1 })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Practise' }).last().click()
  await expect(page.getByRole('heading', { name: 'Practise', level: 1 })).toBeVisible()
})

test('everything the learner did is gathered, and what comes back can be opened', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-22T09:00:00') })
  const said = (day: string, verse: string) => ({ day, kind: 'step', verse, step: 'memory', rating: 'easy' })
  await withHistory(page, [
    said('2026-11-20', 'vsn-names-1'),
    said('2026-12-20', 'vsn-names-2'),
    { day: '2026-12-21', kind: 'step', verse: 'vsn-names-3', step: 'pieces', rating: 'shaky', words: ['vsn-names-3/0/0'] },
    said('2026-12-22', 'gita-12-1'),
    { day: '2026-12-20', kind: 'reading', text: 'vsn' },
    { day: '2026-12-21', kind: 'japa', item: 'vsn-names-7/58', beads: 108 },
    { day: '2026-12-21', kind: 'japa', item: 'vsn-names-7/58', beads: 108 },
    { day: '2026-12-21', kind: 'japa', item: 'vsn/names', beads: 1000 },
    // The text no longer has this verse.
    said('2026-12-21', 'gone-1'),
  ])
  await page.getByRole('link', { name: 'How far you have come' }).click()

  const learnt = section(page, 'Verses you know by heart')
  await expect(learnt.getByRole('listitem').filter({ hasText: 'Viṣṇu Sahasranāma' })).toContainText(/2 of \d+.*1 more begun/)
  await expect(learnt.getByRole('listitem')).toHaveCount(2)
  await expect(section(page, 'Days of practice')).toContainText('4 days since November 20, 2026')
  await expect(page.getByRole('img', { name: 'Days of practice in the last five weeks: 3' })).toBeVisible()
  await expect(section(page, 'Full readings').getByRole('listitem')).toHaveText(/Viṣṇu Sahasranāma\s*1$/)
  await expect(section(page, 'Japa')).toContainText('2 rounds of 108')
  await expect(section(page, 'Japa').getByRole('link')).toHaveCount(2)

  const next = section(page, 'What comes back next')
  await expect(next.getByRole('link', { name: 'Say 2 verses again' })).toBeVisible()
  await expect(next.getByRole('listitem')).toHaveText(/Tomorrow\s*1 verse/)
  await next.getByRole('link', { name: 'Review 1 word' }).click()
  await expect(page.getByTestId('review-word')).toBeVisible()
})

test('the page fits a narrow phone in Odia', async ({ page }) => {
  await withHistory(page, [
    { day: '2026-12-01', kind: 'step', verse: 'lsn-names-1', step: 'memory', rating: 'easy' },
    { day: '2026-12-01', kind: 'japa', item: 'vsn-dhyana-2-refrain/line-1', beads: 108 },
  ])
  await page.setViewportSize({ width: 320, height: 640 })
  await pick(page, page.getByRole('banner'), { language: 'ଓଡ଼ିଆ' })
  await page.goto('./#/progress')
  await expect(page.locator('html')).toHaveAttribute('lang', 'or')
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('How far you have come')
  // Safari writes Odia dates itself, with the month first. Chrome cannot, and then the app does it.
  const day = await page.evaluate(() => {
    const own = Intl.DateTimeFormat.supportedLocalesOf('or-IN').length > 0
    return own ? new Date(2026, 11, 1).toLocaleDateString('or-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '1 ଡିସେମ୍ବର 2026'
  })
  await expect(page.locator('section[aria-labelledby=days]')).toContainText(`1 ଦିନ, ${day} ଠାରୁ`)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('a file chosen before the saved progress has opened is still imported', async ({ page }) => {
  await page.addInitScript(() => {
    // As on a busy phone: the browser takes its time to open what it has saved.
    const open = indexedDB.open.bind(indexedDB)
    indexedDB.open = (...args) => {
      const request = open(...args)
      const set = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!.set!
      Object.defineProperty(request, 'onsuccess', { set: (heard) => set.call(request, (event: Event) => setTimeout(() => heard.call(request, event), 1500)) })
      return request
    }
  })
  await withHistory(page, [{ day: '2026-12-01', kind: 'step', verse: 'vsn-names-1', step: 'memory', rating: 'easy' }])
})
