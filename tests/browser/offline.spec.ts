import { expect, type Page } from '@playwright/test'
import { test as base } from './scroll'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Part, Verse } from '../../content/types'
import { serveCopy, tone } from './site'

const test = base.extend<{ site: Awaited<ReturnType<typeof serveCopy>> }>({
  site: async ({}, use) => {
    const site = await serveCopy()
    await use(site)
    site.close()
  },
})

/** A first visit saves more than 500 files. Firefox on a GitHub Windows machine writes only about five in a second while it is busy. */
const saved = (page: Page) => expect(page.locator('[data-offline=ready]')).toBeVisible({ timeout: 60_000 })
const appCopies = (page: Page) =>
  page.evaluate(async () => (await caches.keys()).filter((name) => name.startsWith('shloka-path-app-')))

function retitle(site: { read(path: string): string; write(path: string, body: string): void }, title: string) {
  site.write('index.html', site.read('index.html').replace(/<title>.*<\/title>/, `<title>${title}</title>`))
}

/** The fonts that are saved only when their script is chosen. */
const scriptFonts = /^assets\/(tiro-(bangla|kannada|tamil|telugu)|noto-serif-gujarati|jagannatha|gayathri)-.*\.woff2$/
/** The meanings in other languages, saved only when their language is chosen. */
const translations = /^assets\/(meanings|labels)-[a-z]{2}-.*\.json$/
/** The long books, saved a part at a time when the reader opens a chapter or asks for the whole book. */
const longBooks = /^assets\/book-.*\.json$/

/**
 * Opens the site again until it shows the title, as someone would over a few visits. Chrome looks for a new release only
 * after a page has been left alone for a moment, so each visit lasts a little.
 */
const eventually = (page: Page, title: string) =>
  expect.poll(async () => { await page.reload(); return page.title() }, { timeout: 25_000, intervals: [3_000] }).toMatch(new RegExp(`${title}$`))

test('every page opens without a connection', async ({ page, context }) => {
  const missing: string[] = []
  page.on('requestfailed', (request) => {
    // Reloading cancels whatever is still on its way, which is not a missing file.
    if (!['net::ERR_ABORTED', 'NS_BINDING_ABORTED'].includes(request.failure()?.errorText ?? '')) missing.push(request.url())
  })
  await page.goto('./')
  await saved(page)
  await context.setOffline(true)
  await page.reload()
  const links = await page.locator('a[href^="#/"]').evaluateAll((all) => all.map((link) => link.getAttribute('href')!))
  expect(links).toContain('#/read')
  for (const name of new Set(links)) {
    await page.goto(`./${name}`)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 }), name).toBeVisible()
  }
  const fontsReady = await page.evaluate(async () => {
    const faces = await document.fonts.load('16px "Gentium Plus"', 'ṣṇ')
    return faces.length > 0 && faces.every((face) => face.status === 'loaded')
  })
  expect(fontsReady).toBe(true)
  expect(missing).toEqual([])
})

test('the whole text can be read without a connection', async ({ page, context }) => {
  test.setTimeout(90_000) // It opens every verse of every text, one after another.
  const verses: Verse[] = readdirSync('content/texts', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => (JSON.parse(readFileSync(join('content/texts', file), 'utf8')) as Partial<Part>).verses ?? [])
  expect(verses.length).toBeGreaterThan(0)
  await page.goto('./')
  await saved(page)
  await context.setOffline(true)
  await page.reload()
  await page.goto('./#/read/text/vsn')
  const unread = await page.evaluate(async (verses) => {
    const letters = (text: string) => text.replace(/[^\p{L}\p{M}]/gu, '')
    const unread: string[] = []
    for (const { id, lines } of verses) {
      location.hash = `#/read/${id}`
      const shown = () => letters(document.getElementById(id)?.textContent ?? '')
      const complete = () => lines.every((line) => shown().includes(letters(line.printed)))
      for (let wait = 0; !complete() && wait < 40; wait++) await new Promise((next) => setTimeout(next, 50))
      if (!complete()) unread.push(id)
    }
    return unread
  }, verses.map(({ id, lines }) => ({ id, lines: lines.map(({ printed }) => ({ printed })) })))
  expect(unread).toEqual([])
})

test('dates for another city can be worked out without a connection', async ({ page, context }) => {
  await page.goto('./')
  await saved(page)
  await context.setOffline(true)
  await page.goto('./#/ekadashi/city')
  await page.getByLabel('City').fill('Bombay')
  await page.getByRole('button', { name: 'Mumbai' }).click()
  await expect(page.getByRole('heading', { name: 'Dates for Mumbai' })).toBeVisible({ timeout: 20_000 })
})

test('every file of the build is saved, apart from those left out on purpose', async ({ page }) => {
  await page.goto('./')
  await saved(page)
  const built = readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('\\', '/').replace(/^dist\//, ''))
    .filter((file) => file !== 'sw.js' && !file.startsWith('audio/') && !file.startsWith('calendar/') && !/\.(map|wasm|onnx|woff)$/.test(file) && !scriptFonts.test(file) && !translations.test(file) && !longBooks.test(file))
  const kept = await page.evaluate(async () => {
    const [name] = (await caches.keys()).filter((name) => name.startsWith('shloka-path-app-'))
    const requests = await (await caches.open(name)).keys()
    return requests.map((request) => new URL(request.url).pathname.replace('/shloka-path/', ''))
  })
  // The page is there twice: as index.html, and under the address of the site.
  expect(kept.sort()).toEqual(['', ...built].sort())
})

test('a first visit downloads each file once', async ({ page, site }) => {
  await page.goto(site.url)
  await saved(page)
  const assets = site.requests.filter((path) => path.startsWith('assets/'))
  expect(assets.length).toBeGreaterThan(0)
  expect(assets.sort()).toEqual([...new Set(assets)].sort())
})

test('a new release replaces the old copy and keeps progress and audio', async ({ page, context, site }) => {
  await page.goto(site.url)
  await saved(page)
  await page.evaluate(async () => {
    localStorage.setItem('upgrade-test', 'kept')
    await (await caches.open('shloka-path-audio')).put('audio/test.wav?v=1', new Response('kept'))
    await new Promise<void>((done, fail) => {
      const open = indexedDB.open('upgrade-test', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('items').put('kept', 'key')
      open.onsuccess = () => { open.result.close(); done() }
      open.onerror = () => fail(open.error)
    })
  })

  retitle(site, 'Second release')
  site.release()
  site.requests.length = 0
  await page.reload()

  // The page in use is left alone until the reader chooses to reload.
  const notice = page.getByText('A new version is ready')
  await expect(notice).toBeVisible()
  await expect(page).toHaveTitle(/Shloka Path$/)
  expect(site.requests.filter((path) => path.startsWith('assets/')), 'unchanged files are not downloaded again').toEqual([])
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(page).toHaveTitle(/Second release$/)
  await expect(notice).toBeHidden()

  await context.setOffline(true)
  await page.reload()
  await expect(page).toHaveTitle(/Second release$/)
  await saved(page)
  const kept = await page.evaluate(async () => [
    localStorage.getItem('upgrade-test'),
    await (await caches.match('audio/test.wav?v=1'))?.text(),
    await new Promise((done, fail) => {
      const open = indexedDB.open('upgrade-test', 1)
      open.onerror = () => fail(open.error)
      open.onsuccess = () => {
        const get = open.result.transaction('items').objectStore('items').get('key')
        get.onsuccess = () => done(get.result)
      }
    }),
  ])
  expect(kept).toEqual(['kept', 'kept', 'kept'])
})

test('no visit hangs while a new release takes over', async ({ page, site }) => {
  test.slow()
  await page.goto(site.url)
  await saved(page)
  retitle(site, 'Second release')
  site.release()
  // Chrome stops the old worker a second or two after the new one is saved, so some of these visits fall in between.
  for (let visit = 0; visit < 12 && !(await page.title()).endsWith('Second release'); visit++) {
    await page.waitForTimeout(1_500)
    await page.reload({ timeout: 10_000 })
  }
  await expect(page).toHaveTitle(/Second release$/)
})

test('a page left open through an update can still load its own files', async ({ page, context, site }) => {
  test.slow()
  site.write('assets/early-1.js', 'export default "first"')
  site.release()
  await page.goto(site.url)
  await saved(page)
  const [first] = await appCopies(page)

  site.remove('assets/early-1.js')
  retitle(site, 'Second release')
  site.release()
  const other = await context.newPage()
  await other.goto(site.url)
  await eventually(other, 'Second release')
  expect(await page.evaluate(async () => (await fetch('assets/early-1.js')).text())).toContain('first')

  for (const title of ['Third release', 'Fourth release']) {
    retitle(site, title)
    site.release()
    await eventually(other, title)
  }
  await expect.poll(() => appCopies(page), 'only two earlier releases are kept').toHaveLength(3)
  expect(await appCopies(page)).not.toContain(first)
})

test('a half-published release is never used, and the finished one is', async ({ page, context, site }) => {
  await page.goto(site.url)
  await saved(page)

  // The new service worker is out, but the server still hands out the previous page.
  const before = site.read('index.html')
  retitle(site, 'Second release')
  site.release()
  const after = site.read('index.html')
  site.write('index.html', before)
  await page.reload()
  await expect.poll(() => site.requests.filter((path) => path === 'index.html').length).toBeGreaterThan(2)
  await context.setOffline(true)
  await page.reload()
  await expect(page).toHaveTitle(/Shloka Path$/)
  await saved(page)

  await context.setOffline(false)
  site.write('index.html', after)
  await eventually(page, 'Second release')
})

test('a release that cannot start is still replaced by the next one', async ({ page, site }) => {
  const good = site.read('index.html')
  await page.goto(site.url)
  await saved(page)
  site.write('index.html', '<!doctype html><title>Broken release</title>')
  site.release()
  await eventually(page, 'Broken release')

  site.write('index.html', good)
  retitle(site, 'Repaired release')
  site.release()
  await eventually(page, 'Repaired release')
  await saved(page)
})

test('files the browser has lost are saved again at the next visit', async ({ page, context }) => {
  await page.goto('./')
  await saved(page)
  await page.evaluate(async () => { for (const name of await caches.keys()) await caches.delete(name) })
  await page.reload()
  await saved(page)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await saved(page)
})

test('saved audio plays and seeks without a connection, and unsaved audio is not stored', async ({ page, context, site }) => {
  site.write('audio/one.wav', tone(2))
  site.write('audio/two.wav', tone())
  site.release()
  await page.goto(site.url)
  await saved(page)
  await page.reload()
  const kept = await page.evaluate(async () => {
    const cache = await caches.open('shloka-path-audio')
    await cache.put('audio/one.wav?v=aaaa', await fetch('audio/one.wav?v=aaaa'))
    await fetch('audio/two.wav?v=bbbb')
    return (await cache.keys()).map((request) => new URL(request.url).search)
  })
  expect(kept).toEqual(['?v=aaaa'])

  await context.setOffline(true)
  site.close() // In Firefox the service worker still reaches the site when a test turns the connection off.
  const result = await page.evaluate(async () => {
    const piece = await fetch('audio/one.wav?v=aaaa', { headers: { range: 'bytes=0-1' } })
    const end = await fetch('audio/one.wav?v=aaaa', { headers: { range: 'bytes=-4' } })
    const past = await fetch('audio/one.wav?v=aaaa', { headers: { range: 'bytes=999999999-' } })
    // The clip was remade, and the new recording is not saved yet.
    const remade = await fetch('audio/one.wav?v=cccc')
    const audio = new Audio('audio/one.wav?v=aaaa')
    audio.muted = true
    await audio.play()
    audio.currentTime = 1.5
    await new Promise((done, fail) => { audio.onended = done; audio.onerror = fail })
    return {
      piece: [piece.status, piece.headers.get('content-range'), await piece.text()],
      end: [end.status, (await end.arrayBuffer()).byteLength],
      past: past.status,
      remade: (await remade.arrayBuffer()).byteLength,
      ended: audio.ended,
      two: await fetch('audio/two.wav?v=dddd').then(() => 'answered', () => 'refused'),
    }
  })
  expect(result).toEqual({
    piece: [206, 'bytes 0-1/32044', 'RI'],
    end: [206, 4],
    past: 416,
    remade: 32044,
    ended: true,
    two: 'refused',
  })
})

test('all the chanting can be saved, and then plays without a connection', async ({ page, context }) => {
  test.setTimeout(210_000) // There are more than 8,000 clips to save, which takes about 30 seconds on a machine that does nothing else.
  await page.goto('./')
  await saved(page)
  await page.goto('./#/settings/sound')
  await page.getByRole('button', { name: /^Save all audio \(\d+(\.\d+)? MB\)$/ }).click()
  await expect(page.getByText('Done. All audio is saved.')).toBeVisible({ timeout: 180_000 })
  await context.setOffline(true)
  await page.goto('./#/listen/vsn-names-50')
  await page.reload()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('.heard')).toHaveCount(1)
})

test('the chanting of one book can be saved and removed by itself', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept())
  await page.goto('./#/settings/sound')
  await page.getByText('Choose by book').click()
  const book = page.getByRole('listitem').filter({ hasText: 'Viṣṇu Sahasranāma' }).first()
  await book.getByRole('button', { name: /^Save/ }).click()
  await expect(page.getByText('Done. It is saved on this device.')).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('button', { name: /^Save the rest/ })).toBeVisible()
  await book.getByRole('button', { name: /^Remove/ }).click()
  await expect(page.getByText('Saved audio removed.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Save all audio/ })).toBeVisible()
})

test('the font of a chosen script is kept for offline use and through updates, and no other', async ({ page, context, site }) => {
  test.slow()
  const kept = () =>
    page.evaluate(async () => (await (await caches.open('shloka-path-fonts')).keys()).map(({ url }) => url.split('/assets/')[1]).filter((name) => name?.endsWith('.woff2'))) // The meanings in that language are kept there too.
  const fetched = () => [...new Set(site.requests.filter((path) => scriptFonts.test(path)))]
  const shown = async () => {
    await page.goto(`${site.url}#/read/vsn-names-1`)
    await page.reload()
    await expect(page.locator('#vsn-names-1')).toContainText('విష్ణు')
    await expect.poll(() => page.evaluate(() => [...document.fonts].find(({ family }) => family.includes('Tiro Telugu'))?.status)).toBe('loaded')
  }
  await page.goto(site.url)
  await saved(page)
  expect(fetched()).toEqual([])
  await page.goto(`${site.url}#/settings`)
  await page.getByLabel('Letters of the verses').selectOption({ label: 'తెలుగు · Telugu' })
  await expect.poll(kept).toEqual([expect.stringContaining('tiro-telugu')])
  expect(fetched()).toHaveLength(1)

  await context.setOffline(true)
  await shown()
  await context.setOffline(false)

  // A release with a changed font: the new file replaces the old one, although nobody has opened a verse since.
  const [before] = await kept()
  const after = before!.replace(/.{8}\.woff2$/, 'NEWfont1.woff2')
  site.copy(`assets/${before}`, `assets/${after}`)
  const script = site.list('assets').find((file) => file.endsWith('.js') && site.read(file).includes(before!))!
  site.write(script, site.read(script).replaceAll(before!, after))
  site.remove(`assets/${before}`)
  retitle(site, 'New font')
  site.release()
  await eventually(page, 'New font')
  await expect.poll(kept).toEqual([after])
  await context.setOffline(true)
  await shown()
})

test('a text can be downloaded again without a connection', async ({ page, context, site }) => {
  await page.goto(site.url)
  await saved(page)
  await page.goto(`${site.url}#/download/madhurashtakam`)
  await page.reload()
  const make = async () => {
    const waiting = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download PDF' }).click()
    return (await waiting).suggestedFilename()
  }
  expect(await make()).toContain('.pdf')
  await context.setOffline(true)
  expect(await make()).toContain('.pdf')
})
