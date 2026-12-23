import cpuThreads from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import cpuRuntime from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import gpuThreads from 'onnxruntime-web/ort-wasm-simd-threaded.jspi.mjs?url'
import gpuRuntime from 'onnxruntime-web/ort-wasm-simd-threaded.jspi.wasm?url'
import { canIsolate, isolate } from '../lib/isolation'
import { thisDevice } from '../lib/this-device.svelte'
import { keepData, spaceUsed } from '../offline/storage'
import { RATE, type Way } from './engine'
import { bytesOf, cacheName, CACHE_PREFIX, voiceFiles, type Backend, type VoiceFiles } from './files'
import { keep, KEPT_CACHE, keptBytes, nameOf, readKept } from './kept'
import type { FromWorker, Problem, ToWorker } from './make.worker'

declare global {
  /** Set only by tests, to use tiny models in place of the real voice. */
  var voiceTest: { files: VoiceFiles; backend: Backend } | undefined
}

export const STORE = 'shloka-path-device-voice'
/** Set while the page opens itself again to start the download with several processor cores. It holds the verse that was asked for. */
const RESUME = 'shloka-path-voice-start'
/** The voice needs much memory, so it is let go when nothing has been made for a while. */
const IDLE = 180_000
/** Room for the voice and the first verses, on top of the download itself. */
const SPARE = 100e6
/** A smaller device could run out of memory while it makes a line. */
const LEAST_MEMORY = 4
const LEAST_CORES = 4

interface Saved {
  on: boolean
  backend: Backend
  /** "Not now" was the answer, so the question is not asked again. */
  declined: boolean
  way?: Way
  /** Seconds of work for one second of sound, for each way. */
  pace: Partial<Record<Way, number>>
}

export type Trouble = Problem | 'space' | 'browser'
type Made = Extract<FromWorker, { type: 'made' }>

interface Job {
  name: string
  message: Extract<ToWorker, { type: 'make' }>
  promise: Promise<Float32Array>
  resolve: (sound: Float32Array) => void
  reject: (reason: unknown) => void
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function readSaved(): Saved {
  const saved: Saved = { on: false, backend: 'cpu', declined: false, pace: {} }
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(STORE) ?? '{}')
    if (!isObject(kept)) return saved
    saved.on = kept.on === true
    saved.declined = kept.declined === true
    if (kept.backend === 'gpu') saved.backend = 'gpu'
    if (kept.way === 'full' || kept.way === 'short') saved.way = kept.way
    for (const way of ['full', 'short'] as const) {
      const pace = isObject(kept.pace) ? kept.pace[way] : undefined
      if (typeof pace === 'number' && pace > 0) saved.pace[way] = pace
    }
  } catch {
    // Storage is blocked or damaged, so the voice starts as if it were new.
  }
  return saved
}

const isPhone = () => thisDevice.now.system === 'android'

/** What the browser says without being asked for the graphics chip itself. */
function mayWork(): boolean {
  if (globalThis.voiceTest) return true
  if (typeof Worker === 'undefined' || typeof caches === 'undefined' || !crypto.subtle) return false
  const { system } = thisDevice.now
  // Nobody has tried it there, and Safari gives a page much less memory.
  if (system === 'iphone' || system === 'ipad') return false
  const { deviceMemory = 8 } = navigator as { deviceMemory?: number }
  if (deviceMemory < LEAST_MEMORY || (navigator.hardwareConcurrency || 1) < LEAST_CORES) return false
  return mayUseGraphics() || mayUseCores()
}

/** On phones the processor is quicker than the graphics chip: hemanth/sanskrit-tts-web, benchmark.md. */
const mayUseGraphics = () => !isPhone() && 'gpu' in navigator && 'Suspending' in WebAssembly
/** Several cores need the page to be cut off from others. In Safari and Firefox that would break signing in. */
const mayUseCores = () => 'userAgentData' in navigator && (crossOriginIsolated || canIsolate())

async function chooseBackend(): Promise<Backend | undefined> {
  if (globalThis.voiceTest) return globalThis.voiceTest.backend
  if (mayUseGraphics()) {
    const { gpu } = navigator as unknown as { gpu: { requestAdapter: () => Promise<unknown> } }
    if (await gpu.requestAdapter().catch(() => null)) return 'gpu'
  }
  return mayUseCores() ? 'cpu' : undefined
}

/** The computer voice that runs on this device. Nothing is downloaded until the listener asks, and no text or sound leaves the device. */
class DeviceVoice {
  readonly possible = mayWork()
  private saved = $state.raw<Saved>(readSaved())
  state = $state<'idle' | 'downloading' | 'starting'>('idle')
  received = $state(0)
  trouble = $state<Trouble | undefined>()
  /** The line that is being made now. */
  making = $state<string | undefined>()
  /** Bytes of chanting kept on this device. */
  kept = $state(0)

  private worker: Worker | undefined
  private started: Promise<void> | undefined
  private calls = new Map<number, { resolve: (answer: FromWorker) => void; reject: (reason: unknown) => void }>()
  private lastId = 0
  private queue: Job[] = []
  private current: Job | undefined
  private idle: ReturnType<typeof setTimeout> | undefined

  /** Downloaded, and not turned off. */
  get on(): boolean {
    return this.possible && this.saved.on
  }

  get declined(): boolean {
    return this.saved.declined
  }

  get backend(): Backend {
    return this.saved.backend
  }

  get files(): VoiceFiles {
    return globalThis.voiceTest?.files ?? voiceFiles[this.backend]
  }

  /** Size of the download. */
  get bytes(): number {
    const backend = this.saved.on || !mayUseGraphics() ? this.backend : 'gpu'
    return bytesOf(globalThis.voiceTest?.files ?? voiceFiles[backend], backend)
  }

  /** The better sound on a computer, and the quicker one on a phone, as on hemanth's trial page. */
  get way(): Way {
    return this.saved.way ?? (this.backend === 'gpu' ? 'full' : 'short')
  }

  /** Seconds of work for one second of sound. Missing until something has been made. */
  get pace(): number | undefined {
    return this.saved.pace[this.way]
  }

  choose(way: Way): void {
    this.save({ way })
  }

  decline(): void {
    this.save({ declined: true })
  }

  /** Called when the app opens. */
  startUp(): void {
    if (this.resuming !== undefined) {
      sessionStorage.removeItem(RESUME)
      void this.download()
    } else if (this.on && mayUseCores() && !globalThis.voiceTest) {
      void isolate(() => false)
    }
  }

  /** The verse that the listener was waiting for when the page opened itself again, or nothing if it did not. */
  get resuming(): string | undefined {
    try {
      return sessionStorage.getItem(RESUME) ?? undefined
    } catch {
      return undefined // Storage is blocked.
    }
  }

  /** Must be asked for by the listener. */
  async download(verse = ''): Promise<void> {
    if (this.state === 'downloading') return
    this.trouble = undefined
    this.received = 0
    this.state = 'downloading'
    const backend = await chooseBackend()
    if (!backend) return this.stopDownload('browser')
    this.save({ backend, declined: false })
    const space = await spaceUsed()
    if (space && space.quota - space.usage < this.bytes + SPARE && !(await this.isComplete())) return this.stopDownload('space')
    // The voice is more than twice as quick on several cores, also where the graphics chip does most of the work.
    if (!crossOriginIsolated && canIsolate() && mayUseCores() && !new URL(location.href).searchParams.has('isolated')) {
      // The page opens again, and startUp goes on from here.
      sessionStorage.setItem(RESUME, verse)
      await isolate(() => false)
      return
    }
    void keepData()
    try {
      await this.start()
      this.save({ on: true })
      this.state = 'idle'
    } catch (error) {
      if (this.state === 'downloading') this.stopDownload(troubleOf(error))
    }
  }

  private stopDownload(trouble: Trouble | undefined): void {
    this.state = 'idle'
    this.trouble = trouble
  }

  cancelDownload(): void {
    this.stopDownload(undefined)
    sessionStorage.removeItem(RESUME)
    this.close(new Error('Cancelled'))
  }

  /** Takes the voice off this device, with everything it made. */
  async remove(): Promise<void> {
    this.close(new Error('The voice was removed'))
    this.state = 'idle'
    this.trouble = undefined
    try {
      localStorage.removeItem(STORE)
      for (const name of await caches.keys()) if (name.startsWith(CACHE_PREFIX) || name === KEPT_CACHE) await caches.delete(name)
    } catch {
      // Storage is blocked, so there was nothing to remove.
    }
    this.kept = 0
    this.saved = { on: false, backend: 'cpu', declined: false, pace: {} }
  }

  async count(): Promise<void> {
    this.kept = await keptBytes()
  }

  /** The sound of one line, from this device if it was made before. */
  async make(printed: string, melody: string): Promise<Float32Array> {
    const { way } = this
    const name = await nameOf(this.files.revision, way, melody, printed)
    const waiting = [this.current, ...this.queue].find((job) => job?.name === name)
    if (waiting) return waiting.promise
    const kept = await readKept(name)
    if (kept) return kept
    // Another request for the same line may have come while the device was looking.
    const twin = [this.current, ...this.queue].find((job) => job?.name === name)
    if (twin) return twin.promise
    const job = { name, message: { type: 'make', printed, melody, way } } as Job
    job.promise = new Promise((resolve, reject) => Object.assign(job, { resolve, reject }))
    this.queue.push(job)
    void this.work()
    return job.promise
  }

  /** Forgets a line that waits its turn. One that has been begun is finished and kept. */
  cancel(printed: string, melody: string): void {
    const at = this.queue.findIndex(({ message }) => message.printed === printed && message.melody === melody)
    if (at >= 0) this.queue.splice(at, 1)[0]!.reject(new Error('No longer needed'))
  }

  /** Gives back the memory of a voice that is not making anything, for something else that needs much. The next line starts it again. */
  rest(): void {
    if (!this.current && this.state === 'idle') this.close(new Error('Closed'))
  }

  private async work(): Promise<void> {
    if (this.current) return
    clearTimeout(this.idle)
    const job = (this.current = this.queue.shift())
    if (!job) {
      this.making = undefined
      this.idle = setTimeout(() => this.close(new Error('Closed')), IDLE)
      return
    }
    this.making = job.message.printed
    try {
      if (!this.worker) this.state = 'starting'
      await this.start()
      this.state = 'idle'
      const { sound, ms } = (await this.call(job.message)) as Made
      this.trouble = undefined
      this.note(job.message.way, ms / 1000 / (sound.length / RATE))
      job.resolve(sound)
      void keep(job.name, sound)
    } catch (error) {
      this.state = 'idle'
      this.trouble = troubleOf(error)
      job.reject(error)
    }
    this.current = undefined
    void this.work()
  }

  /** The first line also sets things up, so later ones count for more. */
  private note(way: Way, pace: number): void {
    const before = this.saved.pace[way]
    this.save({ pace: { ...this.saved.pace, [way]: before ? before * 0.7 + pace * 0.3 : pace } })
  }

  private async isComplete(): Promise<boolean> {
    return this.saved.on && (await caches.has(cacheName(this.files, this.backend)).catch(() => false))
  }

  private start(): Promise<void> {
    return (this.started ??= this.load().catch((error: unknown) => {
      // A new worker next time, because the runtime cannot start again after it failed.
      this.close(error)
      throw error
    }))
  }

  private async load(): Promise<void> {
    const { backend, files } = this
    const [runtime, threadPath] = backend === 'gpu' ? [gpuRuntime, gpuThreads] : [cpuRuntime, cpuThreads]
    const worker = new Worker(new URL('./make.worker.ts', import.meta.url), { type: 'module' })
    this.worker = worker
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => this.receive(data)
    worker.onerror = (event) => {
      event.preventDefault()
      this.close(new VoiceError('start', event.message))
    }
    const cores = navigator.hardwareConcurrency || 1
    await this.call({
      type: 'load',
      backend,
      files: $state.snapshot(files) as VoiceFiles,
      runtimeUrl: new URL(runtime, location.href).href,
      threadUrl: new URL(threadPath, location.href).href,
      threads: crossOriginIsolated ? Math.min(isPhone() ? 6 : 4, cores) : 1,
    })
  }

  private call(message: ToWorker): Promise<FromWorker> {
    return new Promise((resolve, reject) => {
      const id = ++this.lastId
      this.calls.set(id, { resolve, reject })
      if (this.worker) this.worker.postMessage({ id, ...message })
      else reject(new VoiceError('start'))
    })
  }

  private receive(message: FromWorker): void {
    if (message.type === 'progress') return void (this.received = message.bytes)
    const call = this.calls.get(message.id)
    this.calls.delete(message.id)
    if (message.type === 'failed') call?.reject(new VoiceError(message.problem, message.detail))
    else call?.resolve(message)
  }

  private close(reason: unknown): void {
    clearTimeout(this.idle)
    this.worker?.terminate()
    this.worker = undefined
    this.started = undefined
    const calls = [...this.calls.values()]
    this.calls.clear()
    for (const { reject } of calls) reject(reason)
  }

  private save(change: Partial<Saved>): void {
    this.saved = { ...this.saved, ...change }
    try {
      localStorage.setItem(STORE, JSON.stringify(this.saved))
    } catch {
      // The choice lasts until the page is closed.
    }
  }
}

class VoiceError extends Error {
  constructor(readonly problem: Problem, detail = '') {
    super(`The computer voice: ${problem}. ${detail}`)
  }
}

const troubleOf = (error: unknown): Trouble => (error instanceof VoiceError ? error.problem : 'make')

export const deviceVoice = new DeviceVoice()
