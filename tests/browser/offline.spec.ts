import { expect, test } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'

const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}

/** Serves a copy of the build that a test can replace, the way a new release would. */
async function serveCopy() {
  const root = mkdtempSync(join(tmpdir(), 'shloka-'))
  cpSync('dist', root, { recursive: true })
  const server = createServer((request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname.replace('/shloka-path/', '') || 'index.html'
    try {
      const body = readFileSync(join(root, path))
      response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, done))
  const url = `http://localhost:${(server.address() as AddressInfo).port}/shloka-path/`
  return { root, url, close: () => server.close() }
}

test('opens without a connection', async ({ page, context }) => {
  await page.goto('./')
  await expect(page.locator('[data-offline=ready]')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.goto('./#/credits')
  await expect(page.getByRole('heading', { name: 'Credits' })).toBeVisible()
  const fontsReady = await page.evaluate(async () => {
    const faces = await document.fonts.load('16px "Gentium Plus"', 'ṣṇ')
    return faces.length > 0 && faces.every((face) => face.status === 'loaded')
  })
  expect(fontsReady).toBe(true)
})

test('a new release replaces the old copy and keeps saved data', async ({ page, context }) => {
  const site = await serveCopy()
  try {
    await page.goto(site.url)
    await expect(page.locator('[data-offline=ready]')).toBeVisible()
    await page.evaluate(async () => {
      localStorage.setItem('upgrade-test', 'kept')
      await new Promise<void>((done, fail) => {
        const open = indexedDB.open('upgrade-test', 1)
        open.onupgradeneeded = () => open.result.createObjectStore('items').put('kept', 'key')
        open.onsuccess = () => { open.result.close(); done() }
        open.onerror = () => fail(open.error)
      })
    })

    const saved = () => page.evaluate(() => caches.keys())
    const [before] = await saved()

    const index = join(site.root, 'index.html')
    writeFileSync(index, readFileSync(index, 'utf8').replace('<title>Shloka Path', '<title>Shloka Path, new release'))
    execFileSync('node', ['tools/build-sw.mjs', site.root])

    await page.reload()
    await expect(page).toHaveTitle(/Shloka Path, new release$/)
    // Going offline before the new copy is saved would cut its download short.
    await expect.poll(async () => { const names = await saved(); return names.length === 1 && names[0] !== before }).toBe(true)

    await context.setOffline(true)
    await page.reload()
    await expect(page).toHaveTitle(/Shloka Path, new release$/)
    const kept = await page.evaluate(async () => [
      localStorage.getItem('upgrade-test'),
      await new Promise((done, fail) => {
        const open = indexedDB.open('upgrade-test', 1)
        open.onerror = () => fail(open.error)
        open.onsuccess = () => {
          const get = open.result.transaction('items').objectStore('items').get('key')
          get.onsuccess = () => done(get.result)
        }
      }),
    ])
    expect(kept).toEqual(['kept', 'kept'])
  } finally {
    site.close()
  }
})
