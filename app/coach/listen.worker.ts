// Adapted from Vākya, copyright (c) 2026 CharanNampally, MIT licence. Full text in LICENSE-vakya.txt.
import * as ort from 'onnxruntime-web/wasm'
import { DownloadError, freeNow, getFile, isWasm, openCache, type Bytes } from '../lib/model-download.ts'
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

const CLASSES = 257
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
      const message = error instanceof PlainError ? error.message : error instanceof DownloadError ? (error.damaged ? DAMAGED : DOWNLOAD_FAILED) : fallback
      const cause = error instanceof PlainError || error instanceof DownloadError ? error.cause : error
      send({ id: data.id, type: 'failed', message, detail: String(cause ?? '') })
    }
  })
}

async function load(id: number, { files, runtimeUrl, threadUrl, threads }: Extract<ToWorker, { type: 'load' }>) {
  const cache = await openCache(cacheName(files), CACHE_PREFIX)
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
