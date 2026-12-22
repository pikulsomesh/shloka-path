// Adapted from sanskrit-tts-web, copyright (c) 2026 Hemanth HM, MIT licence. Full text in LICENSE-sanskrit-tts-web.txt.
// Runs the voice, so that the page stays quick while a line is being made.
import type * as Ort from 'onnxruntime-web/wasm'
import { DownloadError, freeNow, getFile, isWasm, openCache } from '../lib/model-download.ts'
import { BANDS, GUIDANCE, join, level, picture, piecesOf, plan, RATE, STEPS, trim, TURN, WIDTH, type Bank, type Piece, type Plan, type Way } from './engine.ts'
import { bytesOf, CACHE_PREFIX, cacheName, type Backend, type VoiceFile, type VoiceFiles } from './files.ts'

export type ToWorker =
  | { type: 'load'; backend: Backend; files: VoiceFiles; runtimeUrl: string; threadUrl: string; threads: number }
  | { type: 'make'; printed: string; melody: string; way: Way }

export type Problem = 'connection' | 'damaged' | 'start' | 'make'

export type FromWorker = { id: number } & (
  | { type: 'progress'; bytes: number }
  | { type: 'ready'; saved: boolean }
  | { type: 'made'; sound: Float32Array<ArrayBuffer>; ms: number }
  | { type: 'failed'; problem: Problem; detail: string }
)

type Session = Ort.InferenceSession
interface Voice {
  backend: Backend
  ort: typeof Ort
  bank: Bank
  bytes: ArrayBuffer
  reader: Session
  painter: Session
  singer: Session
}

let voice: Voice | undefined
let queue = Promise.resolve()

const send = (message: FromWorker, transfer: Transferable[] = []) => self.postMessage(message, { transfer })

self.onmessage = ({ data }: MessageEvent<ToWorker & { id: number }>) => {
  // One at a time, because the runtime cannot do two things at once.
  queue = queue.then(async () => {
    try {
      if (data.type === 'load') await load(data.id, data)
      else await make(data.id, data)
    } catch (error) {
      const problem = error instanceof DownloadError ? (error.damaged ? 'damaged' : 'connection') : data.type === 'load' ? 'start' : 'make'
      send({ id: data.id, type: 'failed', problem, detail: String((error instanceof DownloadError ? error.cause : error) ?? '') })
    }
  })
}

async function load(id: number, { backend, files, runtimeUrl, threadUrl, threads }: Extract<ToWorker, { type: 'load' }>) {
  const cache = await openCache(cacheName(files, backend), CACHE_PREFIX)
  const all = bytesOf(files, backend)
  let saved = true
  let received = 0
  let shown = 0
  const onBytes = (count: number) => {
    received += count
    if (received - shown < 500_000 && received < all) return
    shown = received
    send({ id, type: 'progress', bytes: Math.min(received, all) })
  }
  const get = async (file: VoiceFile) => {
    const result = await getFile(cache, files.baseUrl + file.name, file, onBytes)
    saved &&= result.saved
    return result.bytes
  }

  const bank: Bank = JSON.parse(new TextDecoder().decode(await get(files.list)))
  const bytes = (await get(files.bank)).buffer

  const ort: typeof Ort = backend === 'gpu' ? await import('onnxruntime-web/jspi') : await import('onnxruntime-web/wasm')
  ort.env.logLevel = 'error'
  ort.env.wasm.numThreads = threads
  // Each extra thread starts from this small file. Without it they would start from this worker and never answer.
  if (threads > 1) ort.env.wasm.wasmPaths = { mjs: threadUrl }
  const runtime = await getFile(cache, runtimeUrl, {}, onBytes, isWasm)
  saved &&= runtime.saved
  ort.env.wasm.wasmBinary = runtime.bytes.buffer

  const start = async (file: VoiceFile, provider: 'webgpu' | 'wasm' = 'wasm') => {
    const model = await get(file)
    const session = await ort.InferenceSession.create(model, { executionProviders: [provider], graphOptimizationLevel: 'all' })
    freeNow(model)
    return session
  }
  // The small ones go first, so that a device that cannot run them finds out before the big download.
  const singer = await start(files.singer)
  const reader = await start(files.reader)
  ort.env.wasm.wasmBinary = undefined
  const painter = await start(files.painter, backend === 'gpu' ? 'webgpu' : 'wasm')
  voice = { backend, ort, bank, bytes, reader, painter, singer }
  send({ id, type: 'ready', saved })
}

async function make(id: number, { printed, melody, way }: Extract<ToWorker, { type: 'make' }>) {
  if (!voice) throw new Error('The voice is not ready yet')
  const start = performance.now()
  const parts = []
  for (const piece of piecesOf(printed, melody, way === 'short' && voice.backend === 'cpu')) parts.push({ sound: await sing(voice, melody, piece, way), bare: piece.bare })
  const sound = join(parts) as Float32Array<ArrayBuffer>
  if (sound.length < 0.2 * RATE || !sound.every(Number.isFinite)) throw new Error('The voice made no usable sound')
  send({ id, type: 'made', sound, ms: performance.now() - start }, [sound.buffer])
}

async function sing(voice: Voice, melody: string, piece: Piece, way: Way): Promise<Float32Array> {
  const made = plan(voice.bank, voice.bytes, melody, piece, way)
  const mel = await paint(voice, made, way)
  const { Tensor } = voice.ort
  const input = new Tensor('float32', picture(mel, made), [1, BANDS, made.frames - made.start])
  const { wav } = await voice.singer.run({ mel: input })
  const sound = trim(level((wav!.data as Float32Array).slice(), made.loudness), piece)
  input.dispose()
  wav!.dispose()
  return sound
}

/** Starts from noise and moves towards the sound picture in a few steps. */
async function paint({ ort, reader, painter }: Voice, { frames, letters, given, noise }: Plan, way: Way): Promise<Float32Array> {
  const { Tensor } = ort
  const size = frames * BANDS
  const tensors: Ort.Tensor[] = []
  const tensor = (data: Float32Array, dims: number[]) => {
    const made = new Tensor('float32', data, dims)
    tensors.push(made)
    return made
  }
  try {
    const text = new Tensor('int64', letters, [1, frames])
    tensors.push(text)
    const read = await reader.run({ cond_mel: tensor(given, [1, frames, BANDS]), text_in: text })
    tensors.push(...Object.values(read))
    const both = (read.static_bias!.data as Float32Array).slice()
    const guided = tensor(both, [2, frames, WIDTH])
    const alone = tensor(both.slice(0, frames * WIDTH), [1, frames, WIDTH])
    const rope_cos = tensor((read.rope_cos!.data as Float32Array).slice(0, frames * TURN), [1, frames, TURN])
    const rope_sin = tensor((read.rope_sin!.data as Float32Array).slice(0, frames * TURN), [1, frames, TURN])

    const mel = noise.slice()
    const { times, guided: count } = STEPS[way]
    for (let step = 0; step < times.length - 1; step++) {
      const now = times[step]!
      const move = times[step + 1]! - now
      // The first steps are asked twice, with the text and without, and the difference is made larger.
      const twice = step < count
      const x = new Float32Array(twice ? 2 * size : size)
      x.set(mel)
      if (twice) x.set(mel, size)
      const batch = twice ? 2 : 1
      const input = new Tensor('float32', x, [batch, frames, BANDS])
      const time = new Tensor('float32', new Float32Array(batch).fill(now), [batch])
      const { v_out } = await painter.run({ x: input, static_bias: twice ? guided : alone, t: time, rope_cos, rope_sin })
      const flow = v_out!.data as Float32Array
      for (let i = 0; i < size; i++) mel[i]! += (twice ? flow[i]! + (flow[i]! - flow[size + i]!) * GUIDANCE : flow[i]!) * move
      for (const used of [input, time, v_out!]) used.dispose()
    }
    return mel
  } finally {
    for (const used of tensors) used.dispose()
  }
}
