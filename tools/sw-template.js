// Makes the app work without a connection. tools/build-sw.mjs fills in the three values below.
// The rules it keeps are explained in docs/offline.md.
const VERSION = '__VERSION__'
const FILES = __FILES__ // path: SHA-256
const CHOSEN = __CHOSEN__ // the same, for fonts and translations, which are saved when they are first used
const PREFIX = 'shloka-path-app-'
const CACHE = PREFIX + VERSION
const AUDIO = 'shloka-path-audio'
const CHOSEN_CACHE = 'shloka-path-fonts' // Translations came later, and a new name would lose the fonts people have.
const ROOT = self.registration.scope
const INDEX = ROOT + 'index.html'

self.addEventListener('install', (event) => {
  event.waitUntil(openWithoutWorker(event).catch(() => {}))
  event.waitUntil(saveRelease().then(renewChosen).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldReleases().then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const address = request.url.split(/[?#]/)[0]
  if (request.method !== 'GET' || !address.startsWith(ROOT)) return
  if (address.startsWith(ROOT + 'audio/')) event.respondWith(openAudio(request))
  else if (request.mode === 'navigate' && (address === ROOT || address === INDEX)) event.respondWith(openApp(request))
  else if (CHOSEN[address.slice(ROOT.length)]) event.respondWith(openChosen(request, address.slice(ROOT.length)))
  else event.respondWith(openFile(request))
})

// A page asks whether everything is still here. Browsers can lose saved files, so missing ones are saved again.
self.addEventListener('message', (event) => {
  if (event.data !== 'is-everything-saved') return
  const [port] = event.ports
  event.waitUntil(repair().then(() => port.postMessage(true), () => port.postMessage(false)))
})

async function repair() {
  const saved = new Set((await (await caches.open(CACHE)).keys()).map((request) => request.url))
  if (!Object.keys(FILES).every((path) => saved.has(new URL(ROOT + path).href))) await saveRelease()
}

/**
 * Lets the browser take the page and its files straight from this release's cache, without the code below. While Chrome
 * replaces one worker with the next, it can stop the old one without answering, and a page that asked it would hang.
 * Everything else, and browsers without addRoutes, still go through the fetch event.
 */
async function openWithoutWorker(event) {
  const at = (path) => ({ urlPattern: { pathname: new URL(ROOT + path).pathname.replace(/[^\w/-]/g, '\\$&'), search: '' } })
  await event.addRoutes?.([
    { condition: { requestDestination: 'worker' }, source: 'fetch-event' }, // openFile adds a header
    { condition: { or: ['', ...Object.keys(FILES)].map(at) }, source: { cacheName: CACHE } },
  ])
}

/** Saves every file of this release, or fails and is tried again at the next visit. */
async function saveRelease() {
  const cache = await caches.open(CACHE)
  const names = (await releases()).filter((name) => name !== CACHE).reverse()
  const older = await Promise.all(names.map((name) => caches.open(name)))
  const { 'index.html': index, ...rest } = FILES
  await Promise.all(Object.entries(rest).map(([path, hash]) => saveFile(cache, older, path, hash)))
  // The page goes in last, so a release that has one is complete.
  await saveFile(cache, older, 'index.html', index)
  // openWithoutWorker looks for the exact address.
  await cache.put(ROOT, await cache.match(INDEX))
}

async function saveFile(cache, older, path, hash) {
  const url = ROOT + path
  for (const place of [cache, ...older]) {
    const saved = await place.match(url, { ignoreVary: true })
    if (!saved) continue
    const body = await saved.arrayBuffer()
    if ((await sha256(body)) !== hash) continue
    if (place !== cache) await cache.put(url, copy(body, saved))
    return
  }
  // The page has often just downloaded this file, so the browser's own copy is tried first. It can be out of date,
  // and so can the server's just after a release. The second address avoids both.
  for (const [address, mode] of [[url, 'default'], [`${url}?v=${hash.slice(0, 8)}`, 'reload']]) {
    const response = await fetch(address, { cache: mode })
    if (!response.ok) continue
    const body = await response.arrayBuffer()
    if ((await sha256(body)) === hash) return cache.put(url, copy(body, response))
  }
  throw new Error(`${path} does not belong to this release`)
}

const copy = (body, { headers }) =>
  new Response(body, { headers: { 'content-type': headers.get('content-type') ?? 'application/octet-stream' } })

async function sha256(body) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', body))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const releases = async () => (await caches.keys()).filter((name) => name.startsWith(PREFIX))

/** Keeps two earlier releases for pages that are still open on them. Progress and audio are never touched here. */
async function removeOldReleases() {
  let kept = 0
  for (const name of (await releases()).reverse()) {
    if (name === CACHE) continue
    if (kept < 2 && (await (await caches.open(name)).match(INDEX))) kept++
    else await caches.delete(name)
  }
}

/** The page always comes from the same release as its scripts. The browser looks for a newer one after each visit. */
async function openApp(request) {
  const page = (await (await caches.open(CACHE)).match(INDEX)) ?? (await fetch(request))
  const isolated = new URL(request.url).searchParams.get('isolated')
  if (isolated === null) return page
  // Lets the listening model use several processor cores. The strict pair is for browsers that do not know the newer
  // header yet. It cuts the page off from sign-in pop-ups, so it is only ever sent to this address.
  return withHeaders(
    page,
    isolated === 'strict'
      ? { 'cross-origin-opener-policy': 'same-origin', ...EMBEDDER }
      : { 'document-isolation-policy': 'isolate-and-credentialless' },
  )
}

const EMBEDDER = { 'cross-origin-embedder-policy': 'require-corp' }

function withHeaders(response, extra) {
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries(extra)) headers.set(name, value)
  return new Response(response.body, { status: response.status, headers })
}

async function openFile(request) {
  const own = await (await caches.open(CACHE)).match(request, { ignoreVary: true })
  const file = own ?? (await caches.match(request, { ignoreVary: true })) ?? (await fetch(request))
  // A strict page refuses to start a worker without this. Other pages ignore it.
  return request.destination === 'worker' ? withHeaders(file, EMBEDDER) : file
}

/** The name of such a file without the part that changes with its contents. */
const plainName = (path) => path.replace(/-.{8}\.(woff2|json)$/, '')

async function openChosen(request, path) {
  try {
    const cache = await caches.open(CHOSEN_CACHE)
    await saveChosen(cache, path)
    return await cache.match(ROOT + path)
  } catch {
    return fetch(request)
  }
}

/** Saves a file whole, then removes older versions of it. */
async function saveChosen(cache, path) {
  if (await cache.match(ROOT + path)) return
  await saveFile(cache, [], path, CHOSEN[path])
  for (const { url } of await cache.keys()) {
    if (url !== ROOT + path && plainName(url) === plainName(ROOT + path)) await cache.delete(url)
  }
}

/** A learner who chose a script or language gets its new files with the release. Failing here must not hold the release back. */
async function renewChosen() {
  if (!(await caches.has(CHOSEN_CACHE))) return
  const cache = await caches.open(CHOSEN_CACHE)
  const kept = new Set((await cache.keys()).map(({ url }) => plainName(url)))
  const wanted = Object.keys(CHOSEN).filter((path) => kept.has(plainName(ROOT + path)))
  await Promise.all(wanted.map((path) => saveChosen(cache, path).catch(() => {})))
}

async function openAudio(request) {
  const cache = await caches.open(AUDIO)
  const saved = await cache.match(request.url)
  if (saved) return part(request, saved)
  try {
    return await fetch(request)
  } catch (error) {
    // A remade clip has a new ?v=. Until it is saved, the earlier recording is better than silence.
    const earlier = await cache.match(request.url, { ignoreSearch: true })
    if (earlier) return part(request, earlier)
    throw error
  }
}

/** Safari asks for audio in pieces and will not play it unless it gets them. */
async function part(request, response) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '')
  if (!range || !(range[1] || range[2])) return response
  const body = await response.blob()
  const start = range[1] ? Number(range[1]) : Math.max(0, body.size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), body.size - 1) : body.size - 1
  if (start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${body.size}` } })
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'content-type': response.headers.get('content-type') ?? 'audio/mpeg',
      'content-length': String(end - start + 1),
      'content-range': `bytes ${start}-${end}/${body.size}`,
      'accept-ranges': 'bytes',
    },
  })
}
