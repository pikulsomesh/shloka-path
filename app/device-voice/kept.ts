// Chanting that this device has made, so that a verse is made only once.
import { toPcm } from '../lib/wav'

export const KEPT_CACHE = 'shloka-path-made'
/** About 350 verses. The oldest go first. */
const MOST_BYTES = 150e6

const sizeIn = (url: string) => Number(new URL(url).searchParams.get('bytes')) || 0

/** The address holds the size, so that counting does not have to open every sound. */
const addressOf = (name: string, bytes?: number) => `${location.origin}${import.meta.env.BASE_URL}made/${name}${bytes === undefined ? '' : `?bytes=${bytes}`}`

/** A name for a sound, from everything that shapes it. */
export async function nameOf(...parts: string[]): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('\n'))))
  return Array.from(digest.subarray(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function readKept(name: string): Promise<Float32Array | undefined> {
  try {
    const found = await (await caches.open(KEPT_CACHE)).match(addressOf(name), { ignoreSearch: true })
    if (!found) return undefined
    return Float32Array.from(new Int16Array(await found.arrayBuffer()), (sample) => sample / 32768)
  } catch {
    return undefined
  }
}

/** Not being able to keep a sound is no reason not to play it. */
export async function keep(name: string, sound: Float32Array): Promise<void> {
  try {
    const cache = await caches.open(KEPT_CACHE)
    const pcm = toPcm(sound)
    await cache.put(addressOf(name, pcm.byteLength), new Response(pcm))
    const all = (await cache.keys()).map(({ url }) => url)
    let bytes = all.reduce((sum, url) => sum + sizeIn(url), 0)
    for (const url of all) {
      if (bytes <= MOST_BYTES) break
      bytes -= sizeIn(url)
      await cache.delete(url)
    }
  } catch {
    // It is made again next time.
  }
}

export async function keptBytes(): Promise<number> {
  try {
    if (!(await caches.has(KEPT_CACHE))) return 0
    return (await (await caches.open(KEPT_CACHE)).keys()).reduce((sum, { url }) => sum + sizeIn(url), 0)
  } catch {
    return 0
  }
}
