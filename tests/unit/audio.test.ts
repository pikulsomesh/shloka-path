import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clipUrl, removeClips, removeStaleClips, savedClips, saveClips, type Clip } from '../../app/offline/audio'

const ORIGIN = 'https://example.org'

class FakeCache {
  entries = new Map<string, Response>()
  async keys() {
    return [...this.entries.keys()].map((url) => ({ url }))
  }
  async put(url: string, response: Response) {
    this.entries.set(new URL(url, ORIGIN).href, response)
  }
  async delete(request: { url: string }) {
    return this.entries.delete(request.url)
  }
}

let cache: FakeCache
let served: Record<string, string>
const fetched = vi.fn(async (url: string, _options: RequestInit) => {
  const body = served[url]
  return new Response(body ?? 'missing', { status: body === undefined ? 404 : 200 })
})

/** A clip whose file has the given text, put on the fake server. */
function clip(id: string, text = id): Clip {
  const made = { id, src: `audio/${id}.mp3`, sha256: createHash('sha256').update(text).digest('hex') }
  served[clipUrl(made)] = text
  return made
}

const stored = (item: Clip) => cache.entries.get(ORIGIN + clipUrl(item))

beforeEach(() => {
  cache = new FakeCache()
  served = {}
  fetched.mockClear()
  // Vitest sets this to / whatever the Vite config says.
  vi.stubEnv('BASE_URL', '/shloka-path/')
  vi.stubGlobal('fetch', fetched)
  vi.stubGlobal('caches', {
    open: async (name: string) => {
      expect(name).toBe('shloka-path-audio')
      return cache
    },
    delete: async () => cache.entries.clear(),
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

test('the address changes with the contents', () => {
  const item = { id: 'a', src: 'audio/a.mp3', sha256: '0123456789abcdef' }
  expect(clipUrl(item)).toBe('/shloka-path/audio/a.mp3?v=01234567')
})

test('saves clips with their type and length, and reports progress', async () => {
  const clips = [clip('a'), clip('b', 'longer')]
  const progress = vi.fn()
  expect(await saveClips(clips, progress)).toEqual({ saved: 2, failed: [] })
  expect(progress.mock.calls).toEqual([[0, 2], [1, 2], [2, 2]])
  expect(await savedClips(clips)).toEqual(new Set(['a', 'b']))
  const response = stored(clips[1])!
  expect(response.headers.get('content-type')).toBe('audio/mpeg')
  expect(response.headers.get('content-length')).toBe('6')
  expect(await response.text()).toBe('longer')
})

test('downloads no more than four at a time', async () => {
  let open = 0
  let most = 0
  const clips = Array.from({ length: 10 }, (_, i) => clip(`c${i}`))
  vi.stubGlobal('fetch', async (url: string) => {
    most = Math.max(most, ++open)
    await new Promise((resolve) => setTimeout(resolve, 1))
    open--
    return new Response(served[url])
  })
  expect((await saveClips(clips)).saved).toBe(10)
  expect(most).toBe(4)
})

test('a file with the wrong contents is not stored', async () => {
  const item = clip('a')
  served[clipUrl(item)] = 'something else'
  expect(await saveClips([item])).toEqual({ saved: 0, failed: ['a'] })
  expect(cache.entries.size).toBe(0)
})

test('carries on past failures, and a second run fetches only what is missing', async () => {
  const clips = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => clip(id))
  delete served[clipUrl(clips[1])]
  expect(await saveClips(clips)).toEqual({ saved: 5, failed: ['b'] })

  clip('b')
  fetched.mockClear()
  expect(await saveClips(clips)).toEqual({ saved: 1, failed: [] })
  expect(fetched.mock.calls.map(([url]) => url)).toEqual([clipUrl(clips[1])])
})

test('a remade clip is fetched again and the old copy stays until then', async () => {
  const old = clip('a', 'old')
  await saveClips([old])
  const remade = clip('a', 'new')
  expect(await savedClips([remade])).toEqual(new Set())

  await removeStaleClips([remade])
  expect(stored(old)).toBeDefined()

  expect(await saveClips([remade])).toEqual({ saved: 1, failed: [] })
  await removeStaleClips([remade])
  expect(stored(old)).toBeUndefined()
  expect(await stored(remade)!.text()).toBe('new')
})

test('clips no longer in the list are removed, but an empty list removes nothing', async () => {
  const [a, b] = [clip('a'), clip('b')]
  await saveClips([a, b])
  await removeStaleClips([])
  expect(cache.entries.size).toBe(2)
  await removeStaleClips([a])
  expect(await savedClips([a, b])).toEqual(new Set(['a']))
})

test('stops when storage is full', async () => {
  const clips = Array.from({ length: 12 }, (_, i) => clip(`c${i}`))
  const put = cache.put.bind(cache)
  cache.put = async (url, response) => {
    if (cache.entries.size === 2) throw new DOMException('full', 'QuotaExceededError')
    await put(url, response)
  }
  expect(await saveClips(clips)).toEqual({ saved: 2, failed: [], stopped: 'full' })
  expect(fetched.mock.calls.length).toBeLessThan(12)
})

test('can be cancelled, keeping what was saved', async () => {
  const clips = Array.from({ length: 12 }, (_, i) => clip(`c${i}`))
  const controller = new AbortController()
  const result = await saveClips(clips, (done) => done === 2 && controller.abort(), controller.signal)
  expect(result.stopped).toBe('aborted')
  expect(result.failed).toEqual([])
  expect(result.saved).toBe(cache.entries.size)
  expect(result.saved).toBeLessThan(12)
})

test('cancelling interrupts a download that is under way', async () => {
  const controller = new AbortController()
  vi.stubGlobal('fetch', (_url: string, { signal }: { signal: AbortSignal }) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  )
  setTimeout(() => controller.abort(), 1)
  expect(await saveClips([clip('a')], undefined, controller.signal)).toEqual({ saved: 0, failed: [], stopped: 'aborted' })
})

test('removes all saved audio', async () => {
  const clips = [clip('a'), clip('b')]
  await saveClips(clips)
  await removeClips()
  expect(await savedClips(clips)).toEqual(new Set())
})

test.each([
  ['missing', undefined],
  ['refused', { open: () => Promise.reject(new DOMException('no', 'SecurityError')), delete: () => Promise.reject(new Error()) }],
])('copes with the Cache API being %s', async (_, value) => {
  vi.stubGlobal('caches', value)
  const clips = [clip('a')]
  expect(await savedClips(clips)).toEqual(new Set())
  expect(await saveClips(clips)).toEqual({ saved: 0, failed: [], stopped: 'unsupported' })
  await removeStaleClips(clips)
  await removeClips()
})
