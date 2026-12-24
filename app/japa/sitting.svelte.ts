import type { Verse } from '../../content/types'
import { t } from '../lib/labels'
import { findVerse } from '../lib/text'
import { sharedPlayer } from '../player/player.svelte'
import { bellTrack, sittingTrack } from './bell'

export const lengths = [5, 10, 15, 20, 30] as const

/** The meditation verses of the texts, by their ids. The sentence of the seventh ends in the eighth. The first is offered to a new learner. */
export const choices: readonly (readonly string[])[] = [
  ['vsn-dhyana-3'],
  ['vsn-dhyana-2-refrain'],
  ['vsn-dhyana-1'],
  ['vsn-dhyana-2'],
  ['vsn-dhyana-4'],
  ['vsn-dhyana-5'],
  ['vsn-dhyana-6'],
  ['vsn-dhyana-7', 'vsn-dhyana-8'],
  ['lsn-dhyana-1'],
]

export const versesOf = (choice: readonly string[]): Verse[] => choice.flatMap((id) => findVerse(id)?.verse ?? [])

const KEY = 'shloka-path-sitting'

/** How long to wait before each new try. A busy phone can refuse the sound for some seconds. */
const TRY_AGAIN_MS = [300, 600, 1200, 2400, 2400, 2400]

/** What this device keeps. */
export interface SavedSitting {
  /** The first verse of the choice. */
  verse: string
  minutes: number
}

export function readSitting(text: string | null): SavedSitting {
  const result = { verse: choices[0]![0]!, minutes: 10 }
  try {
    const { verse, minutes } = (JSON.parse(text ?? '{}') ?? {}) as Record<string, unknown>
    if (choices.some(([first]) => first === verse)) result.verse = verse as string
    if (lengths.some((length) => length === minutes)) result.minutes = minutes as number
  } catch {
    // Damaged choices start again.
  }
  return result
}

export type SittingState = 'idle' | 'sitting' | 'paused' | 'over' | 'failed'

/** One sitting in silence, from the first bell to the last. */
export class Sitting {
  state = $state<SittingState>('idle')
  /** Whole minutes still to go, counting the one that has begun. */
  left = $state(0)

  #audio: HTMLAudioElement
  #track?: Blob
  #seconds = 0
  /** How often the browser has refused this sound. */
  #refusals = 0
  /** The new try that is waiting its turn. */
  #retry?: ReturnType<typeof setTimeout>
  /** What the lock screen showed before. */
  #before: MediaMetadata | null = null
  #holdsLockScreen = false

  constructor(audio: HTMLAudioElement = new Audio(), private sound = sittingTrack) {
    this.#audio = audio
    audio.addEventListener('timeupdate', () => this.#follow())
    audio.addEventListener('ended', () => this.#follow())
    audio.addEventListener('error', () => this.#refused())
    // A phone call, unplugged headphones or the lock screen can stop and start the element directly.
    audio.addEventListener('pause', () => {
      if (audio.paused && !audio.ended && this.state === 'sitting') this.#setState('paused')
    })
    audio.addEventListener('play', () => {
      if (!audio.paused && this.state === 'paused') this.#setState('sitting')
    })
  }

  /** Rings the bell once, so that the learner can set how loud it is. Must be called directly from a tap. */
  ring(): void {
    this.#load(bellTrack())
    this.#play()
  }

  /** Must be called directly from a tap, because phones only let a tap start sound. */
  start(minutes: number): void {
    sharedPlayer().pause()
    this.#seconds = minutes * 60
    this.left = minutes
    this.#load(this.sound(minutes))
    this.#takeLockScreen()
    this.#setState('sitting')
    this.#play()
  }

  pause(): void {
    if (this.state !== 'sitting') return
    this.#setState('paused')
    this.#audio.pause()
  }

  resume(): void {
    if (this.state !== 'paused') return
    this.#setState('sitting')
    this.#play()
  }

  /** For when the learner leaves. A last bell that is still sounding may fade by itself. */
  leave(): void {
    if (this.state !== 'over') this.#audio.pause()
    this.#end('idle')
  }

  #follow(): void {
    if (this.state !== 'sitting' && this.state !== 'paused') return
    const seconds = this.#seconds - this.#audio.currentTime
    if (seconds > 0) this.left = Math.ceil(seconds / 60)
    else this.#end('over')
  }

  /** Safari at times refuses a sound the first time, although it is already on the device. */
  #refused(): void {
    // One refusal can be reported more than once.
    if (this.#retry || (this.state !== 'sitting' && this.state !== 'paused')) return
    const { currentTime } = this.#audio
    const wait = TRY_AGAIN_MS[this.#refusals++]
    if (wait === undefined) return this.#end('failed')
    this.#retry = setTimeout(() => {
      this.#retry = undefined
      if (this.state !== 'sitting' && this.state !== 'paused') return
      this.#open(this.#track!) // At a new address, because the old one can stay refused.
      if (currentTime > 0) this.#audio.currentTime = currentTime
      if (this.state === 'sitting') this.#play()
    }, wait)
  }

  #load(sound: Blob): void {
    clearTimeout(this.#retry)
    this.#retry = undefined
    this.#refusals = 0
    this.#track = sound
    this.#open(sound)
  }

  #open(sound: Blob): void {
    const old = this.#audio.src
    this.#audio.src = URL.createObjectURL(sound)
    if (old) URL.revokeObjectURL(old)
  }

  #play(): void {
    this.#audio.play()?.catch((error: DOMException) => {
      // Another sound in its place also rejects play(). Only a refusal means that nothing is heard.
      if (error.name === 'NotAllowedError' && this.state === 'sitting') this.#setState('paused')
    })
  }

  #end(state: 'idle' | 'over' | 'failed'): void {
    this.#setState(state)
    this.#giveBackLockScreen()
  }

  #setState(state: SittingState): void {
    this.state = state
    if (!this.#holdsLockScreen) return
    navigator.mediaSession.playbackState = state === 'sitting' ? 'playing' : state === 'paused' ? 'paused' : 'none'
  }

  /** The buttons of the lock screen and of headphones belong to the player at other times. */
  #takeLockScreen(): void {
    if (!('mediaSession' in navigator) || this.#holdsLockScreen) return
    this.#holdsLockScreen = true
    const { mediaSession } = navigator
    this.#before = mediaSession.metadata
    mediaSession.metadata = new MediaMetadata({ title: t('Quiet sitting') })
    mediaSession.setActionHandler('play', () => this.resume())
    mediaSession.setActionHandler('pause', () => this.pause())
    mediaSession.setActionHandler('stop', () => this.pause())
    mediaSession.setActionHandler('nexttrack', null)
    mediaSession.setActionHandler('previoustrack', null)
  }

  #giveBackLockScreen(): void {
    if (!this.#holdsLockScreen) return
    this.#holdsLockScreen = false
    const { mediaSession } = navigator
    const player = sharedPlayer()
    mediaSession.metadata = this.#before
    mediaSession.playbackState = player.state === 'paused' ? 'paused' : 'none'
    mediaSession.setActionHandler('play', () => player.play())
    mediaSession.setActionHandler('pause', () => player.pause())
    mediaSession.setActionHandler('stop', () => player.stop())
    mediaSession.setActionHandler('nexttrack', () => player.next())
    mediaSession.setActionHandler('previoustrack', () => player.previous())
  }
}

let shared: Sitting | undefined
/** The tap that starts it is on one page, and the silence is on the next. */
export const sharedSitting = () => (shared ??= new Sitting())

export function savedSitting(): SavedSitting {
  try {
    return readSitting(localStorage.getItem(KEY))
  } catch {
    return readSitting(null)
  }
}

export function saveSitting(choice: SavedSitting): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // This browser saves nothing, so the choice lasts until the page closes.
  }
}
