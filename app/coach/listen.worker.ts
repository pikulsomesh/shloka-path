// Adapted from Vākya, copyright (c) 2026 CharanNampally, MIT licence. Full text in LICENSE-vakya.txt.
import * as ort from 'onnxruntime-web/wasm'
import { CACHE_PREFIX, cacheName, type ModelFile, type ModelFiles } from './model-files.ts'
import type { ModelOutput } from './types.ts'

export type ToWorker =
  | { type: 'load'; files: ModelFiles; runtimeUrl: string; threadUrl: string; threads: number }
  | { type: 'listen'; pcm: Float32Array }

export type FromWorker = { id: number } & (
  | { type: 'progress'; fraction: number }
  | { type: 'ready'; vocab: string[]; saved: boolean }
  | { type: 'heard'; output: ModelOutput; ms: number }
  | { type: 'failed'; message: string; detail: string }
)

type Bytes = Uint8Array<ArrayBuffer>

const CLASSES = 257
const STALLED_AFTER = 60_000
const PIECE = 4 * 1024 * 1024
// Only used to show progress, so it does not have to be exact.
const RUNTIME_SIZE = 15_000_000

const DOWNLOAD_FAILED = 'The listening model could not be downloaded. Check your connection and try again.'
const DAMAGED = 'The listening model arrived damaged, so it was not kept. Please try again.'
const CANNOT_START = 'The listening model could not start. This device may be short of memory. Close other tabs and try again.'
const CANNOT_LISTEN = 'The listening model could not work through this recording. Please try again.'

/** An error whose message can be shown to the learner as it is. */
class PlainError extends Error {}

let preprocessor: ort.InferenceSession | undefined
let model: ort.InferenceSession | undefined
let queue = Promise.resolve()

const send = (message: FromWorker, transfer: Transferable[] = []) => self.postMessage(message, { transfer })

self.onmessage = ({ data }: MessageEvent<ToWorker & { id: number }>) => {
  // One at a time, because the runtime cannot do two things at once.
  queue = queue.then(async () => {
    try {
      if (data.type === 'load') await load(data.id, data)
      else await listen(data.id, data.pcm)
    } catch (error) {
      const fallback = data.type === 'load' ? CANNOT_START : CANNOT_LISTEN
      const message = error instanceof PlainError ? error.message : fallback
      const cause = error instanceof PlainError ? error.cause : error
      send({ id: data.id, type: 'failed', message, detail: String(cause ?? '') })
    }
  })
}

async function load(id: number, { files, runtimeUrl, threadUrl, threads }: Extract<ToWorker, { type: 'load' }>) {
  const cache = await openCache(files)
  let saved = true
  const total = RUNTIME_SIZE + (files.preprocessor.size ?? 0) + (files.model.size ?? 0)
  let received = 0
  let shown = -1
  const onBytes = (count: number) => {
    received += count
    // The last step, starting the model, has no measure of its own.
    const percent = Math.min(98, Math.floor((received / total) * 98))
    if (percent > shown) send({ id, type: 'progress', fraction: (shown = percent) / 100 })
  }
  const get = async (url: string, file: Omit<ModelFile, 'name'>, isGood?: (bytes: Bytes) => boolean) => {
    const result = await getFile(cache, url, file, onBytes, isGood)
    saved &&= result.saved
    return result.bytes
  }

  let vocab: string[] = []
  await get(files.baseUrl + files.vocab.name, files.vocab, (bytes) => (vocab = readVocab(bytes)).length === CLASSES)

  // The small files go first, so that a device that cannot run the model finds out before the big download.
  ort.env.logLevel = 'error'
  ort.env.wasm.numThreads = threads
  // Each extra thread starts from this small file. Without it they would start from this worker and never answer.
  if (threads > 1) ort.env.wasm.wasmPaths = { mjs: threadUrl }
  ort.env.wasm.wasmBinary = (await get(runtimeUrl, {}, isWasm)).buffer
  const small = await get(files.baseUrl + files.preprocessor.name, files.preprocessor)
  preprocessor = await ort.InferenceSession.create(small, { executionProviders: ['wasm'] })
  ort.env.wasm.wasmBinary = undefined

  const large = await get(files.baseUrl + files.model.name, files.model)
  model = await ort.InferenceSession.create(large, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
    // The arena reserves memory in ever larger steps, which phones cannot spare.
    enableCpuMemArena: false,
  })
  freeNow(large)
  send({ id, type: 'progress', fraction: 1 })
  send({ id, type: 'ready', vocab, saved })
}

async function listen(id: number, pcm: Float32Array) {
  if (!preprocessor || !model) throw new PlainError('The listening model is not ready yet.')
  if (!pcm.length) throw new PlainError('The recording is empty. Please record again.')
  const start = performance.now()
  const tensors: ort.Tensor[] = []
  try {
    const audio = new ort.Tensor('float32', pcm, [1, pcm.length])
    const length = new ort.Tensor('int64', BigInt64Array.of(BigInt(pcm.length)), [1])
    tensors.push(audio, length)
    const sound = await preprocessor.run({ audio_signal: audio, length })
    tensors.push(...Object.values(sound))
    const result = await model.run({ audio_signal: sound.features, length: sound.feature_lengths })
    tensors.push(...Object.values(result))
    const [batch, frames, classes] = result.logits.dims
    if (result.logits.dims.length !== 3 || batch !== 1 || classes !== CLASSES) {
      throw new Error(`Unexpected model output: ${result.logits.dims}`)
    }
    const data = (result.logits.data as Float32Array).slice()
    send({ id, type: 'heard', output: { data, frames, classes }, ms: performance.now() - start }, [data.buffer])
  } finally {
    for (const tensor of tensors) tensor.dispose()
  }
}

/** Without a cache the model still works, but has to be downloaded on every visit. */
async function openCache(files: ModelFiles): Promise<Cache | undefined> {
  try {
    const name = cacheName(files)
    // An older model is no use any more and takes up a lot of room.
    const old = (await caches.keys()).filter((key) => key.startsWith(CACHE_PREFIX) && key !== name)
    await Promise.all(old.map((key) => caches.delete(key)))
    return await caches.open(name)
  } catch {
    return undefined
  }
}

async function getFile(
  cache: Cache | undefined,
  url: string,
  file: Omit<ModelFile, 'name'>,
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
  if (!(await passes(bytes))) throw new PlainError(DAMAGED, { cause: url })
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
        if (size !== undefined) throw new PlainError(DAMAGED, { cause: `${url} is too long` })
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
    if (error instanceof PlainError) throw error
    throw new PlainError(DOWNLOAD_FAILED, { cause: error })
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
function freeNow(bytes: Bytes) {
  const buffer = bytes.buffer as ArrayBuffer & { transfer?: (size: number) => ArrayBuffer }
  buffer.transfer?.(0)
}

const isWasm = (bytes: Bytes) => String.fromCharCode(...bytes.subarray(0, 4)) === '\0asm'

/** The file is a list, or numbered entries ("0", "1", ...). Anything else gives an empty list. */
function readVocab(bytes: Bytes): string[] {
  try {
    const raw = JSON.parse(new TextDecoder().decode(bytes))
    const list: unknown[] = Array.isArray(raw) ? raw : Object.keys(raw).map((_, index) => raw[index])
    return list.every((token) => typeof token === 'string') ? list : []
  } catch {
    return []
  }
}
