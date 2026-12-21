// Makes the app work without a connection. tools/build-sw.mjs fills in the two values below.
const VERSION = '__VERSION__'
const FILES = __FILES__
const PREFIX = 'shloka-path-app-'
const CACHE = PREFIX + VERSION
const INDEX = new URL('index.html', self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(FILES.map((file) => new Request(new URL(file, self.registration.scope), { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Only old copies of the app are removed. Progress is kept elsewhere and is never touched here.
      const names = await caches.keys()
      await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request))
})

// The newest page when there is a connection, so that nobody is stuck on an old copy.
async function openPage(request) {
  const saved = await caches.match(INDEX, { cacheName: CACHE, ignoreVary: true })
  try {
    const response = await fetch(request.url, { cache: 'no-cache', signal: AbortSignal.timeout(saved ? 4000 : 60000) })
    if (response.ok || !saved) return response
  } catch (error) {
    if (!saved) throw error
  }
  return saved
}

async function openFile(request) {
  return (await caches.match(request, { cacheName: CACHE, ignoreVary: true })) ?? fetch(request)
}
