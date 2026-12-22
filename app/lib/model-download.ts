// Adapted from Vākya, copyright (c) 2026 CharanNampally, MIT licence. Full text in ../coach/LICENSE-vakya.txt.
// Downloads the large files of a model once, checks them, and keeps them on this device.
export type Bytes = Uint8Array<ArrayBuffer>

export interface Check {
  /** Size in bytes, when known. A download of any other size is refused. */
  size?: number
  /** Fingerprint in lower-case hex, when known. */
  sha256?: string
}

/** Either the connection failed, or what arrived is not the file that was asked for. */
export class DownloadError extends Error {
  constructor(readonly damaged: boolean, options?: ErrorOptions) {
    super(damaged ? 'The file is damaged' : 'The download failed', options)
  }
}

const STALLED_AFTER = 60_000
const PIECE = 4 * 1024 * 1024

/** Without a cache the model still works, but has to be downloaded on every visit. */
export async function openCache(name: string, prefix: string): Promise<Cache | undefined> {
  try {
    // An older model is no use any more and takes up a lot of room.
    const old = (await caches.keys()).filter((key) => key.startsWith(prefix) && key !== name)
    await Promise.all(old.map((key) => caches.delete(key)))
    return await caches.open(name)
  } catch {
    return undefined
  }
}

export async function getFile(
  cache: Cache | undefined,
  url: string,
  file: Check,
  onBytes: (count: number) => void,
  isGood: (bytes: Bytes) => boolean = () => true,
): Promise<{ bytes: Bytes; saved: boolean }> {
  const passes = async (bytes: Bytes) =>
    (file.size === undefined || bytes.length === file.size) &&
    (file.sha256 === undefined || (await sha256(bytes)) === file.sha256) &&
    isGood(bytes)

  const kept = await readSaved(cache, url)
  if (kept && (await passes(kept))) {
    onBytes(kept.length)
    return { bytes: kept, saved: true }
  }
  if (kept) await cache?.delete(url).catch(() => false)

  const bytes = await download(url, file.size, onBytes)
  if (!(await passes(bytes))) throw new DownloadError(true, { cause: url })
  return { bytes, saved: await save(cache, url, bytes) }
}

async function readSaved(cache: Cache | undefined, url: string): Promise<Bytes | undefined> {
  try {
    const response = await cache?.match(url)
    return response && new Uint8Array(await response.arrayBuffer())
  } catch {
    return undefined
  }
}

async function download(url: string, size: number | undefined, onBytes: (count: number) => void): Promise<Bytes> {
  const stop = new AbortController()
  let timer = setTimeout(() => stop.abort(), STALLED_AFTER)
  try {
    // "no-store" keeps the browser from holding a second copy, and makes a retry fetch everything again.
    const response = await fetch(url, { signal: stop.signal, cache: 'no-store', credentials: 'omit' })
    if (!response.ok || !response.body) throw new Error(`${response.status} for ${url}`)
    const reader = response.body.getReader()
    // Knowing the size means the file is written once into its final place, with no joining of parts.
    let bytes = new Uint8Array(size ?? 64 * 1024)
    let used = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      clearTimeout(timer)
      timer = setTimeout(() => stop.abort(), STALLED_AFTER)
      if (used + value.length > bytes.length) {
        if (size !== undefined) throw new DownloadError(true, { cause: `${url} is too long` })
        const bigger = new Uint8Array(Math.max(bytes.length * 2, used + value.length))
        bigger.set(bytes.subarray(0, used))
        bytes = bigger
      }
      bytes.set(value, used)
      used += value.length
      onBytes(value.length)
    }
    // A short file is never padded out: the size check that follows refuses it.
    return used === bytes.length ? bytes : bytes.slice(0, used)
  } catch (error) {
    if (error instanceof DownloadError) throw error
    throw new DownloadError(false, { cause: error })
  } finally {
    clearTimeout(timer)
    stop.abort()
  }
}

async function save(cache: Cache | undefined, url: string, bytes: Bytes): Promise<boolean> {
  if (!cache) return false
  try {
    await cache.put(url, new Response(inPieces(bytes)))
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') return false
  }
  try {
    // For browsers that cannot save from a stream. This briefly needs a second copy in memory.
    await cache.put(url, new Response(bytes))
    return true
  } catch {
    return false
  }
}

function inPieces(bytes: Bytes) {
  let at = 0
  return new ReadableStream<Bytes>({
    pull(controller) {
      if (at >= bytes.length) return controller.close()
      controller.enqueue(bytes.subarray(at, at + PIECE))
      at += PIECE
    },
  }, { highWaterMark: 0 })
}

async function sha256(bytes: Bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** The runtime has its own copy by now. Waiting for the browser to clean up could take minutes. */
export function freeNow(bytes: Bytes) {
  const buffer = bytes.buffer as ArrayBuffer & { transfer?: (size: number) => ArrayBuffer }
  buffer.transfer?.(0)
}

export const isWasm = (bytes: Bytes) => String.fromCharCode(...bytes.subarray(0, 4)) === '\0asm'
