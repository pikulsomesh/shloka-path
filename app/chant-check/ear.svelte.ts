import { diedWhileStarting, fitOf, forgetDeath, markStart } from '../coach/fit'
import { SAMPLE_RATE } from '../coach/audio'
import { Listener } from '../coach/listen'
import { LISTENING } from '../coach/messages'
import { keepSingle, knownSpeed } from '../coach/speed'
import type { ModelOutput } from '../coach/types'
import { deviceVoice } from '../device-voice/device-voice.svelte'
import { canIsolate, isolate } from '../lib/isolation'
import { thisDevice } from '../lib/this-device.svelte'
import { keepData, spaceUsed } from '../offline/storage'

/** Set while the page opens itself again to use several processor cores. */
const RESUME = 'shloka-path-ear-start'
/** The model needs close to 1 GB of memory, so it is let go soon after the learner leaves. */
const IDLE = 60_000
/** The download, and room for the app to go on saving. */
const ROOM = 300e6
/** A first try that takes longer than this has hung. A slow phone needs a few seconds. */
const TOO_LONG = 90_000
/** From here on the files have arrived and the model is starting. That is the moment when a device can run out of memory. */
const ARRIVED = 0.97

export const DOWNLOAD_MB = 200

const canRecord = () =>
  typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof AudioWorkletNode !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

/** Chrome, Edge and Samsung Internet. In Safari and Firefox several cores would break signing in. */
const mayUseCores = () => 'userAgentData' in navigator

/** Two are nearly as quick as four on a small processor, and leave room for the page. */
export const threadsFor = (cores: number): number => (cores >= 8 ? 4 : cores >= 3 ? 2 : 1)

/** Listens to chanting on this device. Nothing is downloaded until the learner asks, and no sound leaves the device. */
class Ear {
  state = $state<'idle' | 'getting' | 'starting' | 'ready'>('idle')
  /** Whether the download is on this device. Undefined until that is known. */
  saved = $state<boolean | undefined>()
  /** From 0 to 1. */
  fraction = $state(0)
  /** In English, to be shown with t(). */
  trouble = $state('')
  private died = $state(diedWhileStarting())
  private listener = new Listener()
  private visitors = 0
  private idle: ReturnType<typeof setTimeout> | undefined
  /** Changes with every start and stop, so that a late answer is ignored. */
  private turn = 0

  get fit() {
    return fitOf(thisDevice.now, (navigator as { deviceMemory?: number }).deviceMemory, this.died)
  }

  /** Where it is false, Practise does not mention listening at all. A device that failed once may try again. */
  get possible(): boolean {
    return canRecord() && this.fit.reason !== 'little'
  }

  get vocab(): string[] {
    return this.listener.vocab
  }

  /** The learner has opened the page. A model that is here already starts by itself. */
  async open(): Promise<void> {
    this.visitors++
    clearTimeout(this.idle)
    if (this.state !== 'idle') return
    this.saved = await Listener.isSaved()
    let resuming = false
    try {
      resuming = sessionStorage.getItem(RESUME) !== null
      sessionStorage.removeItem(RESUME)
    } catch {
      // Storage is blocked.
    }
    if ((resuming || this.saved) && this.fit.level !== 'no') await this.start()
  }

  /** The learner has left the page, and may be back for the next verse in a moment. */
  leave(): void {
    clearTimeout(this.idle)
    // The page of the next verse can open before this one closes.
    if (--this.visitors > 0) return
    this.idle = setTimeout(() => this.stop(), IDLE)
  }

  async start(): Promise<void> {
    if (this.state !== 'idle') return
    const turn = ++this.turn
    this.trouble = ''
    this.fraction = 0
    this.state = this.saved ? 'starting' : 'getting'
    if (this.died) {
      forgetDeath()
      this.died = false
    }
    if (!this.saved) {
      const space = await spaceUsed()
      if (turn !== this.turn) return
      if (space && space.quota - space.usage < ROOM) {
        this.state = 'idle'
        this.trouble = LISTENING.space
        return
      }
      void keepData()
    }
    if (await this.openAgain()) return
    if (turn !== this.turn) return
    deviceVoice.rest()
    const several = crossOriginIsolated && this.fit.threads === 'measure'
    const threads = several ? (knownSpeed()?.threads ?? threadsFor(navigator.hardwareConcurrency || 1)) : 1
    try {
      try {
        await this.load(threads)
      } catch (error) {
        // What went wrong with the connection would go wrong again.
        if (threads === 1 || turn !== this.turn || !(await Listener.isSaved())) throw error
        this.listener.close()
        await this.load(1)
        keepSingle({ ms: 0, heard: '' })
      }
      if (turn !== this.turn) return
      this.state = 'ready'
      this.saved = this.listener.saved
    } catch (error) {
      if (turn !== this.turn) return
      this.listener.close()
      this.state = 'idle'
      // A start that hung was closed by the clock, and says only that.
      this.trouble = Object.values<string>(LISTENING).find((text) => text === (error as Error).message) ?? LISTENING.start
      this.saved = await Listener.isSaved()
    }
  }

  /** Several cores need the page to arrive with special headers, so it opens once more and goes on from there. */
  private async openAgain(): Promise<boolean> {
    const isOpen = crossOriginIsolated || new URL(location.href).searchParams.has('isolated')
    if (isOpen || this.fit.threads === 'one' || !mayUseCores() || !canIsolate() || !navigator.serviceWorker.controller) return false
    try {
      sessionStorage.setItem(RESUME, '1')
    } catch {
      return false
    }
    await isolate(() => false)
    // The browser is leaving this page. If it has not after a while, one core has to do.
    await new Promise((resolve) => setTimeout(resolve, 5000))
    sessionStorage.removeItem(RESUME)
    return false
  }

  /** Loads the model and lets it listen once, because a model that loads can still fail at its first work. */
  private async load(threads: number): Promise<void> {
    let finished: (() => void) | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await this.listener.load((fraction) => {
        this.fraction = fraction
        if (fraction < ARRIVED || finished) return
        this.state = 'starting'
        finished = markStart()
        timer = setTimeout(() => this.listener.close(), TOO_LONG)
      }, threads)
      await this.listener.listen(new Float32Array(2 * SAMPLE_RATE).map((_, i) => 0.05 * Math.sin(i / 12)))
    } finally {
      clearTimeout(timer)
      finished?.()
    }
  }

  listen(pcm: Float32Array): Promise<ModelOutput> {
    return this.listener.listen(pcm).then(({ output }) => output)
  }

  /** Ends a download, or gives the memory back. */
  stop(): void {
    clearTimeout(this.idle)
    this.turn++
    this.listener.close()
    this.state = 'idle'
  }
}

export const ear = new Ear()
