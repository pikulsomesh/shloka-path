import { level, MAX_SECONDS, SAMPLE_RATE } from './audio.ts'

const MESSAGES = {
  insecure: 'The microphone only works on a secure page. Open this page with an address that starts with https://.',
  unsupported: 'This browser cannot record sound. Update it, or open this page in Safari on an iPhone or Chrome on Android.',
  denied:
    'The microphone is blocked. Allow the microphone for this site in your browser settings, and for the browser in your phone settings. Then reload the page.',
  'no-microphone': 'No microphone was found. Connect one, or use a phone, and try again.',
  busy: 'The microphone could not be opened. Another app may be using it. End any call, close other apps that record, and try again.',
  'already-recording': 'A recording is already running. Stop it before you start another.',
  'not-recording': 'Nothing is being recorded. Tap record first.',
  interrupted: 'The recording was interrupted, so it was not kept. Stay on this page while you chant, and record again.',
  cancelled: 'The recording was cancelled.',
  failed: 'The recording did not work. Reload the page and try again.',
} as const

export type RecorderCode = keyof typeof MESSAGES

/** `message` is written for the learner. `cause` holds the browser's own error, if there was one. */
export class RecorderError extends Error {
  readonly code: RecorderCode

  constructor(code: RecorderCode, cause?: unknown) {
    super(MESSAGES[code], { cause })
    this.name = 'RecorderError'
    this.code = code
  }
}

/** Why a recording ended without a call to stop(). */
export type EndReason = 'limit' | 'interrupted' | 'failed'

// Sound reaches the page a little late, so keep listening briefly after the tap on stop.
const TAIL_MS = 150
const START_MS = 5000
const FLUSH_MS = 1000
// If this much sound is missing compared with the clock, the take has a hole in it.
const MISSING_SECONDS = 1

interface Run {
  phase: 'starting' | 'recording' | 'stopping' | 'ended'
  context: AudioContext
  stream?: MediaStream
  source?: MediaStreamAudioSourceNode
  node?: AudioWorkletNode
  blocks: Float32Array<ArrayBuffer>[]
  length: number
  startedAt: number
  listeners: AbortController
  released: boolean
  error?: RecorderError
  /** Never resolves. Rejects as soon as the run fails or is cancelled. */
  failure: Promise<never>
  reject: (error: RecorderError) => void
  /** Called when the sound thread has sent everything. */
  flushed?: () => void
}

/**
 * Records the raw voice. One recorder can be used again and again.
 * Call start() directly inside the tap handler, before any await, or iPhones may refuse the sound.
 */
export class Recorder {
  /**
   * Called when recording ends by itself; the microphone is already off.
   * After 'limit', stop() returns the sound. After the others, stop() throws the reason.
   */
  onEnd?: (reason: EndReason) => void

  /** Samples a second in what stop() returns, and the most seconds in one recording. Speech checking needs the defaults. */
  constructor(private rate = SAMPLE_RATE, private maxSeconds = MAX_SECONDS) {}

  /** Seconds of sound that have arrived so far. */
  get seconds(): number {
    return this.#run ? this.#run.length / this.#run.context.sampleRate : 0
  }

  #run?: Run
  #stopping?: Promise<Float32Array<ArrayBuffer>>

  /** Resolves once sound is really arriving, so the learner can begin. */
  async start(onLevel?: (rms: number) => void): Promise<void> {
    if (this.#run && this.#run.phase !== 'ended') throw new RecorderError('already-recording')
    if (!window.isSecureContext) throw new RecorderError('insecure')
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new RecorderError('unsupported')

    let run: Run
    try {
      run = createRun()
    } catch (error) {
      throw new RecorderError('failed', error)
    }
    this.#run = run
    try {
      await Promise.race([this.#open(run, onLevel), run.failure])
      run.phase = 'recording'
      run.startedAt = performance.now()
    } catch (error) {
      release(run)
      if (this.#run === run) this.#run = undefined
      throw error instanceof RecorderError ? error : new RecorderError('failed', error)
    }
  }

  /** Ends the recording and returns it with one channel, at 16 kHz unless another rate was asked for. */
  stop(): Promise<Float32Array<ArrayBuffer>> {
    this.#stopping ??= this.#finish().finally(() => (this.#stopping = undefined))
    return this.#stopping
  }

  /** Throws the recording away and turns the microphone off at once. Safe to call at any time. */
  cancel(): void {
    const run = this.#run
    this.#run = undefined
    if (run) fail(run, new RecorderError('cancelled'))
  }

  async #open(run: Run, onLevel?: (rms: number) => void): Promise<void> {
    const { context } = run
    // Not awaited: on an iPhone this may only settle once the microphone is open.
    context.resume().catch(() => {})
    const stream = await openMicrophone()
    if (run.released) {
      // Cancelled while the permission question was showing.
      for (const track of stream.getTracks()) track.stop()
      return
    }
    run.stream = stream

    await within(START_MS, running(context), 'busy')
    await within(START_MS, context.audioWorklet.addModule(new URL('./capture-worklet.js', import.meta.url)), 'failed')
    if (run.released) return

    const source = (run.source = context.createMediaStreamSource(stream))
    const node = (run.node = new AudioWorkletNode(context, 'capture', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCount: 1,
      channelCountMode: 'explicit',
    }))
    const limit = Math.round(this.maxSeconds * context.sampleRate)
    const firstBlock = new Promise<void>((resolve) => {
      node.port.onmessage = ({ data }: MessageEvent<Float32Array<ArrayBuffer> | null>) => {
        if (data === null) return run.flushed?.()
        if (run.error || run.phase === 'ended') return
        const block = data.subarray(0, limit - run.length)
        run.blocks.push(block)
        run.length += block.length
        resolve()
        if (run.length >= limit) this.#limit(run)
        else onLevel?.(level(block))
      }
    })
    node.onprocessorerror = () => this.#break(run, 'failed')

    const { signal } = run.listeners
    const interrupted = () => this.#break(run, 'interrupted')
    const [track] = stream.getAudioTracks()
    track.addEventListener('ended', interrupted, { signal })
    // iPhones mute the track when a call or Siri takes the microphone.
    track.addEventListener('mute', interrupted, { signal })
    context.addEventListener('statechange', () => context.state !== 'running' && interrupted(), { signal })
    document.addEventListener('visibilitychange', () => document.hidden && interrupted(), { signal })
    window.addEventListener('pagehide', interrupted, { signal })
    // Any of these may have happened before we were listening.
    if (track.readyState === 'ended' || context.state !== 'running' || document.hidden) return interrupted()

    source.connect(node)
    // Browsers only run nodes that lead to the speaker. This one sends silence.
    node.connect(context.destination)
    await within(START_MS, firstBlock, 'busy')
  }

  async #finish(): Promise<Float32Array<ArrayBuffer>> {
    const run = this.#run
    if (!run) throw new RecorderError('not-recording')
    if (run.phase === 'starting') {
      this.cancel()
      throw new RecorderError('not-recording')
    }
    try {
      if (run.error) throw run.error
      if (run.phase === 'recording') {
        run.phase = 'stopping'
        const flushed = new Promise<void>((resolve) => (run.flushed = resolve))
        await Promise.race([wait(TAIL_MS), flushed, run.failure])
        const elapsed = (performance.now() - run.startedAt) / 1000
        run.node?.port.postMessage('stop')
        // If the sound thread has died, go on with what has already arrived.
        await Promise.race([flushed, wait(FLUSH_MS), run.failure])
        if (elapsed - run.length / run.context.sampleRate > MISSING_SECONDS) throw new RecorderError('interrupted')
        release(run)
      }
      return await Promise.race([resample(join(run), run.context.sampleRate, this.rate), run.failure])
    } catch (error) {
      throw error instanceof RecorderError ? error : new RecorderError('failed', error)
    } finally {
      release(run)
      if (this.#run === run) this.#run = undefined
    }
  }

  #limit(run: Run): void {
    // Already stopping: let stop() finish with the full recording.
    if (run.phase === 'stopping') return run.flushed?.()
    run.phase = 'ended'
    release(run)
    this.onEnd?.('limit')
  }

  #break(run: Run, code: 'interrupted' | 'failed'): void {
    if (run.released) return
    // The learner had already tapped stop, so the recording is whole.
    if (run.phase === 'stopping') return run.flushed?.()
    const wasRecording = run.phase === 'recording'
    fail(run, new RecorderError(code))
    if (!wasRecording) return
    run.phase = 'ended'
    this.onEnd?.(code)
  }
}

function createRun(): Run {
  let reject!: Run['reject']
  const failure = new Promise<never>((_, no) => (reject = no))
  failure.catch(() => {})
  return {
    phase: 'starting',
    context: new AudioContext(),
    blocks: [],
    length: 0,
    startedAt: 0,
    listeners: new AbortController(),
    released: false,
    failure,
    reject,
  }
}

function fail(run: Run, error: RecorderError): void {
  run.error = error
  run.blocks = []
  release(run)
  run.reject(error)
}

/** Turns the microphone light off. Safe to call twice. */
function release(run: Run): void {
  if (run.released) return
  run.released = true
  run.listeners.abort()
  for (const track of run.stream?.getTracks() ?? []) track.stop()
  run.source?.disconnect()
  run.node?.disconnect()
  run.context.close().catch(() => {})
}

async function openMicrophone(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    })
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    if (name === 'NotAllowedError' || name === 'SecurityError') throw new RecorderError('denied', error)
    if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new RecorderError('no-microphone', error)
    if (name === 'NotReadableError' || name === 'AbortError') throw new RecorderError('busy', error)
    if (name === 'NotSupportedError') throw new RecorderError('unsupported', error)
    throw new RecorderError('failed', error)
  }
}

/** Resolves when the sound engine runs, asking again whenever it settles in another state. */
function running(context: AudioContext): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (context.state === 'running') {
        context.removeEventListener('statechange', check)
        resolve()
      } else if (context.state !== 'closed') {
        context.resume().then(check, () => {})
      }
    }
    context.addEventListener('statechange', check)
    check()
  })
}

function join(run: Run): Float32Array<ArrayBuffer> {
  const out = new Float32Array(run.length)
  let at = 0
  for (const block of run.blocks) {
    out.set(block, at)
    at += block.length
  }
  return out
}

async function resample(pcm: Float32Array<ArrayBuffer>, rate: number, wanted: number): Promise<Float32Array<ArrayBuffer>> {
  if (rate === wanted || pcm.length === 0) return pcm
  // Browsers do not filter when they change the rate, so sounds above half the new rate (at 16 kHz every "s" has them)
  // would fold down into the voice. Take them out first, at the original rate.
  const clean = rate > wanted ? await render(pcm, rate, rate, LOW_PASS, wanted * LOW_PASS_SHARE) : pcm
  return render(clean, rate, wanted, [])
}

// The four parts of a steep (8th order Butterworth) low-pass filter, as Q values.
const LOW_PASS = [0.5098, 0.6013, 0.9, 2.5629]
const LOW_PASS_SHARE = 7 / 16

async function render(
  pcm: Float32Array<ArrayBuffer>, from: number, to: number, lowPass: number[], frequency = 0,
): Promise<Float32Array<ArrayBuffer>> {
  const offline = new OfflineAudioContext(1, Math.ceil((pcm.length * to) / from), to)
  const buffer = offline.createBuffer(1, pcm.length, from)
  buffer.copyToChannel(pcm, 0)
  const source = offline.createBufferSource()
  source.buffer = buffer
  let last: AudioNode = source
  for (const q of lowPass) {
    // Web Audio wants Q in decibels here.
    last = last.connect(new BiquadFilterNode(offline, { type: 'lowpass', frequency, Q: 20 * Math.log10(q) }))
  }
  last.connect(offline.destination)
  source.start()
  return (await offline.startRendering()).getChannelData(0) as Float32Array<ArrayBuffer>
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function within<T>(ms: number, work: Promise<T>, code: RecorderCode): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new RecorderError(code)), ms)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}
