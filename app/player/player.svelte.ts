import type { PlayerItem } from './catalog'
import { chanting } from '../lib/chanting.svelte'
import { cueAt, makeSilence, makeTrack, wordAt, type Cue, type PauseMode, type Track } from './sound'

export type PlayerState = 'idle' | 'playing' | 'paused' | 'finished' | 'failed' | 'asleep'

export interface PlayerOptions {
  speed: number
  /** How many times each shloka is heard. */
  repeats: number
  pause: PauseMode
  /** Start the playlist again when it ends. */
  loop: boolean
}

interface Upcoming {
  promise: Promise<Track>
  track?: Track
}

/** Stop when this many verses in a row cannot be loaded. */
const GIVE_UP_AFTER = 3
/** How often the browser is asked to play a sound that is already on the device. Safari at times refuses the first time. */
const TRIES = 3
const TRY_AGAIN_MS = 300

/**
 * Plays a list of verses through one ordinary audio element, which phones allow to continue with the screen locked.
 * The element is never left empty between verses: a phone may suspend a page that has gone quiet.
 */
export class Player {
  state = $state<PlayerState>('idle')
  items = $state.raw<PlayerItem[]>([])
  index = $state(0)
  /** Which hearing of the current verse this is, from 1. */
  round = $state(1)
  cue = $state.raw<Cue | undefined>()
  /** The printed word being heard, counted from 0. Missing when only the line is known. */
  word = $state<number | undefined>()
  loading = $state(false)
  /** Labels of verses that could not be loaded and were passed over. */
  skipped = $state.raw<string[]>([])
  /** When the sleep timer ends, as a time in milliseconds. */
  sleepAt = $state<number | undefined>()
  options = $state.raw<PlayerOptions>({ speed: 1, repeats: 1, pause: 'none', loop: false })

  private audio: HTMLAudioElement
  private silence: string | undefined
  private tracks = new Map<number, Upcoming>()
  /** The track in the audio element. Its address must stay valid until another takes its place. */
  private current: Track | undefined
  private failures = 0
  /** How often the browser has refused the current track. */
  private refusals = 0
  private onplace: ((item: PlayerItem | undefined) => void) | undefined
  /** Changes whenever something else should play, so that a late download is ignored. */
  private request = 0
  /** Where to begin in a verse that is still loading. */
  private startAt: { line: number; word: number } | undefined
  private frame = 0

  constructor(
    audio: HTMLAudioElement = new Audio(),
    private make: (item: PlayerItem, pause: PauseMode) => Promise<Track> = makeTrack,
  ) {
    this.audio = audio
    audio.preload = 'auto'
    audio.addEventListener('ended', () => this.ended())
    audio.addEventListener('timeupdate', () => this.follow())
    audio.addEventListener('error', () => this.refused())
    // A phone call, unplugged headphones or a car's own buttons can start and stop the element directly.
    audio.addEventListener('pause', () => {
      if (audio.paused && !audio.ended && this.state === 'playing') this.setState('paused')
    })
    audio.addEventListener('play', () => {
      if (!audio.paused && this.state === 'paused') this.setState('playing')
    })
    this.connectLockScreen()
    chanting.playFrom = (line, word) => {
      const index = this.item?.verse.lines.findIndex((own) => own === line) ?? -1
      if (index >= 0) this.playFrom(index, word)
    }
  }

  get item(): PlayerItem | undefined {
    return this.items[this.index]
  }

  get active(): boolean {
    return this.state === 'playing' || this.state === 'paused'
  }

  /**
   * Must be called directly from a tap, because phones only let a tap start sound.
   * onplace hears of every verse as it begins, and of undefined when the last one has ended.
   */
  start(items: PlayerItem[], index = 0, onplace?: (item: PlayerItem | undefined) => void): void {
    this.clearTracks()
    this.items = items.filter((item) => item.lines.length > 0)
    this.onplace = onplace
    this.skipped = []
    this.failures = 0
    if (this.items.length) this.open(Math.min(index, this.items.length - 1))
    else this.stop()
  }

  toggle(): void {
    if (this.state === 'playing') this.pause()
    else this.play()
  }

  play(): void {
    if (this.state === 'paused') {
      this.setState('playing')
      this.playElement()
    } else if (this.state !== 'playing' && this.items.length) {
      this.start(this.items, 0, this.onplace)
    }
  }

  pause(): void {
    if (this.state !== 'playing') return
    this.setState('paused')
    this.audio.pause()
  }

  next(): void {
    if (this.active) this.advance()
  }

  /** Goes back to the start of this verse, or to the one before if this one has only just begun. */
  previous(): void {
    if (!this.active) return
    const justBegun = this.round === 1 && this.audio.currentTime < 3
    this.open(justBegun ? Math.max(0, this.index - 1) : this.index)
  }

  /** Goes to a word of this verse, or to the start of its line when the words are not timed, and plays from there. */
  playFrom(line: number, word: number): void {
    if (!this.active) return
    this.startAt = { line, word }
    if (this.current && !this.loading) this.seek(this.current)
    if (this.state === 'paused') this.play()
  }

  /** Stops after the verse that is playing when the time is up. Zero turns the timer off. */
  sleepAfter(minutes: number): void {
    this.sleepAt = minutes ? Date.now() + minutes * 60_000 : undefined
  }

  stop(): void {
    this.request++
    this.sleepAt = undefined
    this.audio.pause()
    this.setState('idle')
    this.loading = false
    this.show(undefined)
    this.items = []
    this.clearTracks()
    chanting.lines = []
  }

  /** Speed, repeats and looping change at once. A new pause setting begins with the next verse. */
  configure(options: PlayerOptions): void {
    const pauseChanged = options.pause !== this.options.pause
    this.options = options
    this.setSpeed()
    if (pauseChanged && this.active) {
      this.clearTracks()
      if (!this.loading) this.prepareAhead()
    }
  }

  private open(index: number): void {
    const request = ++this.request
    this.index = index
    this.round = 1
    this.startAt = undefined
    this.show(undefined)
    const { verse, lines } = this.items[index]!
    chanting.lines = lines.map(({ line }) => verse.lines[line]!)
    this.setState('playing')
    this.describe()
    this.onplace?.(this.items[index])
    const upcoming = this.upcoming(index)
    if (upcoming.track) return this.begin(upcoming.track)
    this.loading = true
    this.replaceCurrent(undefined)
    this.audio.loop = true
    this.audio.src = this.silence ??= makeSilence()
    this.playElement()
    upcoming.promise.then(
      (track) => request === this.request && this.begin(track),
      () => request === this.request && this.passOver(),
    )
  }

  private begin(track: Track): void {
    this.failures = 0
    this.refusals = 0
    this.loading = false
    this.audio.loop = false
    this.audio.src = track.url
    this.replaceCurrent(track)
    this.show(track.cues[0], 0)
    this.seek(track)
    this.setSpeed()
    if (this.state === 'playing') this.playElement()
    this.prepareAhead()
  }

  private ended(): void {
    if (!this.current || this.state !== 'playing') return
    if (this.sleepAt !== undefined && Date.now() >= this.sleepAt) {
      this.onplace?.(this.items[this.index + 1])
      this.finish('asleep')
    } else if (this.round < this.options.repeats) {
      this.round++
      this.audio.currentTime = 0
      this.playElement()
    } else this.advance()
  }

  private advance(): void {
    if (this.index + 1 < this.items.length) this.open(this.index + 1)
    else if (this.options.loop) this.open(0)
    else {
      this.onplace?.(undefined)
      this.finish('finished')
    }
  }

  /** The browser could not play the element's sound. */
  private refused(): void {
    const { current: track, request } = this
    if (!track || this.audio.src !== track.url) return
    if (++this.refusals >= TRIES) return this.passOver()
    const time = this.audio.currentTime
    setTimeout(() => {
      if (request !== this.request || track !== this.current) return
      this.audio.src = track.url
      if (time > 0) this.audio.currentTime = time
      this.setSpeed()
      if (this.state === 'playing') this.playElement()
    }, TRY_AGAIN_MS)
  }

  private passOver(): void {
    const label = this.item?.verse.label
    if (label && !this.skipped.includes(label)) this.skipped = [...this.skipped, label]
    // Forget the failed attempt, so that coming back to this verse tries again.
    this.tracks.delete(this.index)
    if (++this.failures >= Math.min(GIVE_UP_AFTER, this.items.length)) this.finish('failed')
    else this.advance()
  }

  private finish(state: 'finished' | 'failed' | 'asleep'): void {
    this.request++
    this.sleepAt = undefined
    this.audio.pause()
    this.loading = false
    this.show(undefined)
    chanting.lines = []
    this.setState(state)
  }

  private follow(): void {
    if (!this.current || this.loading || !this.active) return
    const time = this.audio.currentTime
    this.show(cueAt(this.current.cues, time), time)
  }

  private show(cue: Cue | undefined, time = 0): void {
    this.cue = cue
    this.word = wordAt(cue, time)
    chanting.line = cue?.kind === 'line' ? this.item?.verse.lines[cue.line!] : undefined
    chanting.word = this.word
  }

  private seek(track: Track): void {
    const { startAt } = this
    this.startAt = undefined
    if (!startAt) return
    const sung = track.cues.filter(({ kind, line }) => kind === 'line' && line === startAt.line)
    // Learning by ear also sings half a line, which may not hold this word.
    const cue = sung.find(({ start, end, words }) => {
      const time = words?.[startAt.word] ?? start
      return startAt.word === 0 || (time >= start && time < end)
    })
    if (!cue) return
    // The first word starts with its line, so that its opening sound is never cut.
    const time = (startAt.word > 0 && cue.words?.[startAt.word]) || cue.start
    this.audio.currentTime = time
    this.show(cue, time)
  }

  /** Time updates come only about four times a second, too few for single words. Frames stop when the screen is off,
      so they are used for the display alone. */
  private watch(): void {
    if (typeof requestAnimationFrame === 'undefined') return
    cancelAnimationFrame(this.frame)
    if (this.state !== 'playing') return
    this.frame = requestAnimationFrame(() => {
      this.follow()
      this.watch()
    })
  }

  private upcoming(index: number): Upcoming {
    const known = this.tracks.get(index)
    if (known) return known
    const made: Upcoming = { promise: this.make(this.items[index]!, this.options.pause) }
    made.promise.then((track) => (made.track = track), () => {})
    this.tracks.set(index, made)
    return made
  }

  private replaceCurrent(track: Track | undefined): void {
    const old = this.current
    this.current = track
    const stillListed = [...this.tracks.values()].some((upcoming) => upcoming.track === old)
    if (old && old !== track && !stillListed) URL.revokeObjectURL(old.url)
  }

  /** Keeps the next two verses ready and lets go of the rest. */
  private prepareAhead(): void {
    const keep: number[] = []
    for (let step = 1; step <= 2; step++) {
      const next = this.index + step
      if (next < this.items.length) keep.push(next)
      else if (this.options.loop) keep.push(next % this.items.length)
    }
    for (const index of [...this.tracks.keys()]) if (!keep.includes(index)) this.release(index)
    for (const index of keep) this.upcoming(index)
  }

  private clearTracks(): void {
    for (const index of [...this.tracks.keys()]) this.release(index)
  }

  private release(index: number): void {
    this.tracks.get(index)?.promise.then(
      (track) => track !== this.current && URL.revokeObjectURL(track.url),
      () => {},
    )
    this.tracks.delete(index)
  }

  private setSpeed(): void {
    this.audio.defaultPlaybackRate = this.options.speed
    this.audio.playbackRate = this.options.speed
  }

  private playElement(): void {
    this.audio.play()?.catch((error: DOMException) => {
      // Replacing one sound with the next also rejects the first play(). Only a refusal means that nothing is heard.
      if (error.name === 'NotAllowedError' && this.state === 'playing') this.setState('paused')
    })
  }

  private setState(state: PlayerState): void {
    this.state = state
    this.watch()
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.playbackState = state === 'playing' ? 'playing' : state === 'paused' ? 'paused' : 'none'
  }

  private describe(): void {
    const verse = this.item?.verse
    if (!verse || !('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: verse.label,
      artist: verse.lines[0]?.printed ?? '',
      album: verse.section,
      artwork: [192, 512].map((size) => ({
        src: `${import.meta.env.BASE_URL}icons/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: 'image/png',
      })),
    })
  }

  private connectLockScreen(): void {
    if (!('mediaSession' in navigator)) return
    const actions: [MediaSessionAction, () => void][] = [
      ['play', () => this.play()],
      ['pause', () => this.pause()],
      ['nexttrack', () => this.next()],
      ['previoustrack', () => this.previous()],
      ['stop', () => this.stop()], // A key of its own on many Windows keyboards.
    ]
    for (const [action, handler] of actions) navigator.mediaSession.setActionHandler(action, handler)
  }
}

let shared: Player | undefined
/** One player for the whole app, so that sound continues when the learner opens another page. */
export const sharedPlayer = () => (shared ??= new Player())
