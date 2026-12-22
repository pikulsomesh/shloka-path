export interface Clip {
  id: string
  /** Relative to the site root. The name stays the same when a clip is remade; only sha256 changes. */
  src: string
  sha256: string
  bytes?: number
  seconds?: number
}

export interface SaveResult {
  /** How many clips were stored this time, not counting those already there. */
  saved: number
  /** Clips that were tried and could not be stored. */
  failed: string[]
  /** Set when it ended before trying every clip. */
  stopped?: 'full' | 'aborted' | 'unsupported'
}

/** The service worker reads this cache too, by full address including the ?v= part. */
const CACHE = 'shloka-path-audio'
const AT_ONCE = 4

const types: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
}

export function clipUrl(clip: Clip): string {
  return `${import.meta.env.BASE_URL}${clip.src}?v=${clip.sha256.slice(0, 8)}`
}

/** Undefined where the Cache API is missing or refused, as in some private windows. */
async function openCache(): Promise<Cache | undefined> {
  try {
    return await caches.open(CACHE)
  } catch {
    return undefined
  }
}

/** Cache keys are full addresses and clipUrl is not, so both are compared without the origin. */
function address(url: string): { path: string; full: string } {
  const { pathname, search } = new URL(url, 'https://localhost')
  return { path: pathname, full: pathname + search }
}

async function savedIn(cache: Cache, clips: Clip[]): Promise<Set<string>> {
  const stored = new Set((await cache.keys()).map((request) => address(request.url).full))
  return new Set(clips.filter((clip) => stored.has(address(clipUrl(clip)).full)).map((clip) => clip.id))
}

/** The ids whose current version is saved. */
export async function savedClips(clips: Clip[]): Promise<Set<string>> {
  const cache = await openCache()
  return cache ? savedIn(cache, clips) : new Set()
}

async function sha256(body: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', body))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function saveClip(cache: Cache, clip: Clip, signal: AbortSignal): Promise<void> {
  const url = clipUrl(clip)
  // no-store: a wrong copy must not come back from the browser's own cache on the next try.
  const response = await fetch(url, { cache: 'no-store', signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const body = await response.arrayBuffer()
  if ((await sha256(body)) !== clip.sha256) throw new Error(`${url}: not the expected file`)
  signal.throwIfAborted()
  const extension = clip.src.split('.').pop() ?? ''
  const type = types[extension] ?? response.headers.get('content-type') ?? 'application/octet-stream'
  await cache.put(url, new Response(body, { headers: { 'content-type': type, 'content-length': `${body.byteLength}` } }))
}

/** Saves the clips not saved yet. onProgress counts saved clips, including those already there. */
export async function saveClips(
  clips: Clip[],
  onProgress?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<SaveResult> {
  const result: SaveResult = { saved: 0, failed: [] }
  const cache = await openCache()
  if (!cache) return { ...result, stopped: 'unsupported' }

  const already = await savedIn(cache, clips)
  const waiting = clips.filter((clip) => !already.has(clip.id))
  onProgress?.(already.size, clips.length)

  // One controller for both reasons to stop, because AbortSignal.any is missing in older Safari versions.
  const stopper = new AbortController()
  const stop = stopper.signal
  const cancel = () => stopper.abort()
  if (signal?.aborted) cancel()
  signal?.addEventListener('abort', cancel)
  let full = false

  async function work() {
    while (!stop.aborted) {
      const clip = waiting.shift()
      if (!clip) return
      try {
        await saveClip(cache!, clip, stop)
      } catch (error) {
        if ((error as Error).name === 'QuotaExceededError') {
          full = true
          cancel()
        }
        else if (!stop.aborted) result.failed.push(clip.id)
        continue
      }
      result.saved++
      onProgress?.(already.size + result.saved, clips.length)
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work))
  signal?.removeEventListener('abort', cancel)

  if (full) result.stopped = 'full'
  else if (signal?.aborted && already.size + result.saved + result.failed.length < clips.length) result.stopped = 'aborted'
  return result
}

/**
 * Removes audio that is no longer needed. An older version of a clip stays until the new one is saved,
 * and an empty list removes nothing, because it more likely means the list is missing.
 */
export async function removeStaleClips(clips: Clip[]): Promise<void> {
  if (!clips.length) return
  const cache = await openCache()
  if (!cache) return
  const saved = await savedIn(cache, clips)
  const current = new Map(clips.map((clip) => [address(clipUrl(clip)).path, clip]))
  for (const request of await cache.keys()) {
    const { path, full } = address(request.url)
    const clip = current.get(path)
    if (clip && (!saved.has(clip.id) || full === address(clipUrl(clip)).full)) continue
    await cache.delete(request)
  }
}

/** Deletes these clips, whichever version of them is saved. */
export async function removeSome(clips: Clip[]): Promise<void> {
  const cache = await openCache()
  if (!cache) return
  const paths = new Set(clips.map((clip) => address(clipUrl(clip)).path))
  for (const request of await cache.keys()) if (paths.has(address(request.url).path)) await cache.delete(request)
}

/** Deletes all saved audio. */
export async function removeClips(): Promise<void> {
  try {
    await caches.delete(CACHE)
  } catch {
    // No Cache API, so nothing was saved.
  }
}
