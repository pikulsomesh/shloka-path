// Finds the fastest way to run the listening model on this device.
import { SAMPLE_RATE } from './audio.ts'
import { Listener, runtimeUrl } from './listen.ts'
import { modelFiles } from './model-files.ts'
import type { ModelOutput } from './types.ts'

const STORE = 'shloka-path-speech-speed'
const SECONDS = 8 // about one chanted half verse
const RUNS = 3
const GIVE_UP_AFTER = 90_000

export interface Speed {
  threads: number
  /** Time to work through eight seconds of sound, for each number of threads that was tried. */
  tried: { threads: number; ms: number }[]
}

interface Kept extends Partial<Speed> {
  device: string
  /** Set while a number of threads is being tried. If it is still there next time, that try took the page down. */
  trying?: number
}

const cores = () => navigator.hardwareConcurrency || 1
// A new model, runtime, browser version or device is measured afresh.
const device = () => [modelFiles.revision, runtimeUrl(), cores(), crossOriginIsolated, navigator.userAgent].join(' ')

function read(): Kept {
  try {
    const kept: Kept = JSON.parse(localStorage.getItem(STORE) ?? '{}')
    if (kept.device === device()) return kept
  } catch {
    // Nothing usable was kept.
  }
  return { device: device() }
}
function keep(kept: Kept) {
  try {
    localStorage.setItem(STORE, JSON.stringify(kept))
  } catch {
    // It will be measured again next time.
  }
}

export function knownSpeed(): Speed | undefined {
  const { threads, tried } = read()
  return threads && tried ? { threads, tried } : undefined
}
export const forgetSpeed = () => localStorage.removeItem(STORE)

/** Phones and Macs mix fast and slow cores, so more threads can be slower. Only measuring tells. */
export const choices = (count: number, isolated: boolean): number[] => (isolated ? [1, 2, 4, 6, 8, 12].filter((n) => n <= count) : [1])

export function fastest(tried: Speed['tried']): number {
  const best = Math.min(...tried.map((t) => t.ms))
  // Close calls go to fewer threads, which use less battery.
  return tried.find((t) => t.ms <= best * 1.05)!.threads
}

/** The strongest token at each moment. A setting that changes any of them is not used. */
function gist({ data, classes }: ModelOutput): string {
  const out: number[] = []
  for (let row = 0; row < data.length; row += classes) {
    let best = 0
    for (let c = 1; c < classes; c++) if (data[row + c]! > data[row + best]!) best = c
    out.push(best)
  }
  return out.join(' ')
}

/** A buzz with a moving pitch and pulses, so the model has some sound to work on. */
function testSound(): Float32Array {
  let phase = 0
  return Float32Array.from({ length: SECONDS * SAMPLE_RATE }, (_, i) => {
    const t = i / SAMPLE_RATE
    phase += (140 + 40 * Math.sin(t * 2)) / SAMPLE_RATE
    return 0.15 * ((phase % 1) - 0.5) * (1 + Math.sin(t * 20))
  })
}

export interface Timing {
  ms: number
  heard: string
}

export async function time(listener: Listener, sound = testSound()): Promise<Timing> {
  const times: number[] = []
  let heard = ''
  // The first run also sets things up, so it does not count.
  for (let run = 0; run <= RUNS; run++) {
    const { output, ms } = await listener.listen(sound)
    if (run) times.push(ms)
    heard = gist(output)
  }
  return { ms: Math.round(times.sort((a, b) => a - b)[Math.floor(RUNS / 2)]!), heard }
}

/** Keeps the result of a device that only runs on one thread. */
export function keepSingle({ ms }: Timing): Speed {
  const speed = { threads: 1, tried: [{ threads: 1, ms }] }
  keep({ device: device(), ...speed })
  return speed
}

/** `single` is the time on one thread. Loads the saved model again for each other choice and times that. */
export async function measureSpeed(single: Timing, onStep: (done: number, total: number) => void): Promise<Speed> {
  const kept = read()
  const list = choices(cores(), crossOriginIsolated).filter((n) => n > 1 && (!kept.trying || n < kept.trying))
  const sound = testSound()
  const tried: Speed['tried'] = [{ threads: 1, ms: single.ms }]
  // Leaving the page is not a failure, so it clears the mark.
  const leave = () => keep({ device: device() })
  addEventListener('pagehide', leave)
  for (const [n, threads] of list.entries()) {
    onStep(n, list.length)
    keep({ device: device(), trying: threads })
    const listener = new Listener()
    // Closing it makes whatever it was doing fail, so a try that hangs is skipped.
    const timer = setTimeout(() => listener.close(), GIVE_UP_AFTER)
    try {
      await listener.load(() => {}, threads)
      const { ms, heard } = await time(listener, sound)
      if (heard === single.heard) tried.push({ threads, ms })
      // Once more threads are clearly slower, even more will not help.
      if (ms > 1.3 * Math.min(...tried.map((t) => t.ms))) break
    } catch {
      // This number of threads does not work here. The others may.
    } finally {
      clearTimeout(timer)
      listener.close()
    }
  }
  removeEventListener('pagehide', leave)
  const speed = { threads: fastest(tried), tried }
  keep({ device: device(), ...speed })
  return speed
}

export const canMeasure = () => choices(cores(), crossOriginIsolated).length > 1

/**
 * A browser lets a page use several cores only if it arrives with special headers. The service worker adds them when the
 * address has "?isolated". Chrome, Edge and other Chromium browsers know a header that leaves the rest of the app alone.
 * Safari and Firefox need the older, strict pair.
 */
export async function isolate(isBusy: () => boolean): Promise<void> {
  const address = new URL(location.href)
  if (crossOriginIsolated || address.searchParams.has('isolated') || !('serviceWorker' in navigator) || import.meta.env.DEV) return
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
  }
  if (isBusy() || location.hash !== address.hash) return
  address.searchParams.set('isolated', 'userAgentData' in navigator ? '' : 'strict')
  location.replace(address)
}

/** The rest of the app goes back to its normal address, where signing in works in every browser. */
export function leaveIsolation() {
  const address = new URL(location.href)
  if (!address.searchParams.has('isolated')) return
  address.searchParams.delete('isolated')
  location.replace(address)
}
