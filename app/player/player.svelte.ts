import type { PlayerItem } from './catalog'
import { chanting } from '../lib/chanting.svelte'
import { thisDevice } from '../lib/this-device.svelte'
import { cueAt, makeLongTrack, makeSilence, makeTrack, playingSeconds, wordAt, type Cue, type PauseMode, type Span, type Track } from './sound'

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
  /** Index of the last verse that was asked for. */
  last: number
  pause: PauseMode
  meaning: boolean
}

/** Reads the meaning of a verse, then calls done. What it returns stops the reading. */
export interface MeaningTeller {
  tell: (verse: string, done: () => void) => () => void
}

/** Stop when this many verses in a row cannot be loaded. */
const GIVE_UP_AFTER = 3
/** How often the browser is asked to play a sound that is already on the device. Safari at times refuses the first time. */
const TRIES = 3
const TRY_AGAIN_MS = 300

/** About how much one track holds on an iPhone or iPad, in seconds. Five minutes take about 14 MB and load in a few seconds. */
const LONG = 300
/** How long before the end of a verse the player acts, in seconds. Every verse ends in at least 1.2 seconds of silence. */
const BEFORE_END = 0.5

/** iPhones and iPads. A choice in Settings counts, so that a wrong guess can be corrected. */
export const onApple = () => thisDevice.now.system === 'iphone' || thisDevice.now.system === 'ipad'

/**
 * Plays a list of verses through one ordinary audio element, which phones allow to continue with the screen locked.
 * The element is never left empty between verses: a phone may suspend a page that has gone quiet.
 *
 * On an iPhone or iPad one track holds several verses, and it never plays to its end. When a sound ends there while the
 * screen is off, iOS may close the app's sound, and only opening the app starts it again (webkit.org/b/261858). So
 * repeating, starting again and changing tracks all happen in the silence just before the end.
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

  /** Something that sounds along with the chanting. */
  private company: { sound: (on: boolean) => void } | undefined
  /** Reads the meaning after each verse. */
  private teller: MeaningTeller | undefined
  /** Stops the voice that is reading. Missing when none is. */
  private hush: (() => void) | undefined
  private audio: HTMLAudioElement
  private silence: string | undefined
  private tracks = new Map<number, Upcoming>()
  /** The track in the audio element. Its address must stay valid until another takes its place. */
  private current: Track | undefined
  /** Index of the last verse in the current track, and whether that track is no longer the right one to go on with. */
  private last = 0
  private stale = false
  /** Where the sound was when it was last looked at. */
  private before = 0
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
    private make: (item: PlayerItem, pause: PauseMode, meaning: boolean) => Promise<Track> = makeTrack,
    private makeLong: (items: PlayerItem[], pause: PauseMode, meaning: boolean) => Promise<Track> = makeLongTrack,
    private long: () => boolean = onApple,
  ) {
    this.audio = audio
    audio.preload = 'auto'
    audio.addEventListener('ended', () => (this.hush ? this.holdSilence() : this.ended()))
    audio.addEventListener('timeupdate', () => this.follow())
    audio.addEventListener('error', () => this.refused())
    // A phone call, unplugged headphones or a car's own buttons can start and stop the element directly.
    audio.addEventListener('pause', () => {
      if (audio.paused && !audio.ended && this.state === 'playing') this.setState('paused')
    })
    audio.addEventListener('play', () => {
      if (!audio.paused && this.state === 'paused') this.setState('playing')
    })
    // iOS forgets what the lock screen should do if it is told before any sound has begun, and shows other buttons.
    audio.addEventListener('playing', () => this.long() && this.connectLockScreen())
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
    this.stale = true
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
    const justBegun = this.round === 1 && this.audio.currentTime - (this.span?.start ?? 0) < 3
    this.open(justBegun ? Math.max(0, this.index - 1) : this.index)
  }

  /** Goes to a word of this verse, or to the start of its line when the words are not timed, and plays from there. */
  playFrom(line: number, word: number): void {
    if (!this.active) return
    this.startAt = { line, word }
    if (this.current && !this.loading) this.seek(this.current)
    if (this.state === 'paused') this.play()
  }

  /** Lets something sound whenever the chanting does. Without it the chanting is alone again. */
  accompany(company: { sound: (on: boolean) => void } | undefined): void {
    if (company !== this.company) this.company?.sound(false)
    this.company = company
    if (this.state === 'playing') company?.sound(true)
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
    if (pauseChanged) this.renewTracks()
  }

  /** Has the meaning read after each verse, or no longer. It begins with the next verse. */
  readMeanings(teller: MeaningTeller | undefined): void {
    if (teller === this.teller) return
    this.teller = teller
    this.quiet()
    this.renewTracks()
  }

  /** The verses after this one are laid out in another way now. */
  private renewTracks(): void {
    if (!this.active) return
    this.clearTracks()
    this.stale = this.current?.spans !== undefined
    if (!this.loading) this.prepareAhead()
  }

  private quiet(): void {
    this.hush?.()
    this.hush = undefined
  }

  /** Reads the meaning after the last hearing of a verse. The sound goes round in silence until it has been read. */
  private readMeaning(): void {
    if (this.round < this.options.repeats || !this.teller) return this.ended()
    const { request } = this
    this.hush = this.teller.tell(this.item!.verse.id, () => {
      this.hush = undefined
      if (request === this.request && this.state === 'playing') this.ended()
    })
  }

  private holdSilence(): void {
    const cue = cueAt(this.current?.cues ?? [], this.before)
    if (cue?.kind !== 'meaning') return this.ended()
    this.moveTo(cue.start)
    this.playElement()
  }

  private open(index: number): void {
    const request = ++this.request
    this.quiet()
    this.index = index
    this.round = 1
    this.startAt = undefined
    this.show(undefined)
    const { verse, lines } = this.items[index]!
    chanting.lines = lines.map(({ line }) => verse.lines[line]!)
    this.setState('playing')
    this.describe()
    this.onplace?.(this.items[index])
    const span = this.stale ? undefined : this.spanOf(index)
    if (span) {
      this.refusals = 0
      this.loading = false
      this.moveTo(span.start)
      return this.playElement()
    }
    const upcoming = this.upcoming(index)
    if (upcoming.track) return this.begin(upcoming.track, upcoming)
    // What was being made for another place in the list can wait, because the listener is waiting for this one.
    for (const other of [...this.tracks.keys()]) if (other < index || other > index + 2) this.release(other)
    this.loading = true
    this.replaceCurrent(undefined)
    this.audio.loop = true
    this.audio.src = this.silence ??= makeSilence()
    this.playElement()
    upcoming.promise.then(
      (track) => request === this.request && this.begin(track, upcoming),
      () => request === this.request && this.passOver(),
    )
  }

  private begin(track: Track, { last, pause, meaning }: Upcoming): void {
    this.failures = 0
    this.refusals = 0
    this.loading = false
    this.stale = track.spans !== undefined && (pause !== this.options.pause || meaning !== !!this.teller)
    this.last = last
    // A long track is left before its end. If the phone was too slow for that, it starts over instead of ending.
    this.audio.loop = track.spans !== undefined
    this.audio.src = track.url
    this.replaceCurrent(track)
    if (track.spans) {
      this.noteMissing(track.spans)
      const span = this.span ?? track.spans.find(({ index }) => index > this.index)
      if (!span) return this.advance()
      if (span.index !== this.index) this.enter(span.index)
      this.moveTo(span.start)
    } else this.show(track.cues[0], 0)
    this.seek(track)
    this.setSpeed()
    if (this.state === 'playing') this.playElement()
    this.prepareAhead()
  }

  /** Where the current verse lies in a track of several. */
  private get span(): Span | undefined {
    return this.spanOf(this.index)
  }

  private spanOf(index: number): Span | undefined {
    return this.current?.spans?.find((span) => span.index === index)
  }

  /** The verse after this one, passing over any that are missing from the current track. */
  private get following(): number {
    if (!this.current?.spans || this.stale) return this.index + 1
    return this.current.spans.find(({ index }) => index > this.index)?.index ?? this.last + 1
  }

  /** Another verse of the current track has begun. */
  private enter(index: number): void {
    this.index = index
    this.round = 1
    this.refusals = 0
    const { verse, lines } = this.items[index]!
    chanting.lines = lines.map(({ line }) => verse.lines[line]!)
    this.describe()
    this.onplace?.(this.items[index])
  }

  private moveTo(time: number): void {
    this.audio.currentTime = time
    this.before = time
    this.show(cueAt(this.current!.cues, time), time)
  }

  /** Says which verses of a long track could not be loaded. */
  private noteMissing(spans: Span[]): void {
    const missing = this.items.slice(this.index, this.last + 1).filter((_, step) => !spans.some(({ index }) => index === this.index + step))
    const labels = missing.map(({ verse }) => verse.label).filter((label) => !this.skipped.includes(label))
    if (labels.length) this.skipped = [...this.skipped, ...labels]
  }

  private ended(): void {
    if (!this.current || this.state !== 'playing') return
    if (this.sleepAt !== undefined && Date.now() >= this.sleepAt) {
      this.onplace?.(this.items[this.following])
      this.finish('asleep')
    } else if (this.round < this.options.repeats) {
      this.round++
      this.moveTo(this.span?.start ?? 0)
      this.playElement()
    } else this.advance()
  }

  /** Keeps to the right verse in a track of several. True when it moved the sound, so that there is nothing to show yet. */
  private keepPlace(time: number): boolean {
    const { span, before } = this
    const spans = this.current?.spans
    if (!spans || !span) return false
    this.before = time
    if (this.state === 'playing') {
      const final = span === spans.at(-1)
      // The sound started over before anyone noticed that its end was near.
      const wrapped = final && before > span.end - 2 && time < 2
      const over = wrapped || (time >= span.end - BEFORE_END && time < span.end + 1)
      const asleep = this.sleepAt !== undefined && Date.now() >= this.sleepAt
      if (over && (final || asleep || this.stale || this.round < this.options.repeats)) {
        this.ended()
        return true
      }
    }
    if (time < span.start || time >= span.end) {
      const heard = spans.find(({ end }) => time < end)
      if (heard && heard !== span) this.enter(heard.index)
    }
    return false
  }

  private advance(): void {
    const next = this.following
    if (next < this.items.length) this.open(next)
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
    const heard = this.audio.currentTime
    setTimeout(() => {
      if (track !== this.current) return
      // In a long track the listener may have gone to another verse meanwhile, and it is that one which should play.
      if (track.spans ? !this.active : request !== this.request) return
      const time = track.spans ? this.before : heard
      this.audio.src = track.url
      if (time > 0) this.audio.currentTime = time
      this.setSpeed()
      if (this.state === 'playing') this.playElement()
    }, TRY_AGAIN_MS)
  }

  private passOver(): void {
    this.stale = true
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
    // Without a playable sound its time says nothing about the verse.
    if (this.current.spans && (this.audio.error || this.audio.readyState === 0)) return
    const time = this.audio.currentTime
    if (this.hush) {
      const room = cueAt(this.current.cues, this.before)!
      if (time < room.start || time >= room.end - 1) this.holdSilence()
      else this.before = time
      return
    }
    if (this.keepPlace(time)) return
    this.before = time
    const cue = cueAt(this.current.cues, time)
    this.show(cue, time)
    if (cue?.kind === 'meaning' && this.state === 'playing') this.readMeaning()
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
    this.quiet()
    const { start: from, end: to } = this.span ?? { start: 0, end: Infinity }
    const sung = track.cues.filter(({ kind, line, start }) => kind === 'line' && line === startAt.line && start >= from && start < to)
    // Learning by ear also sings half a line, which may not hold this word.
    const cue = sung.find(({ start, end, words }) => {
      const time = words?.[startAt.word] ?? start
      return startAt.word === 0 || (time >= start && time < end)
    })
    if (!cue) return
    // The first word starts with its line, so that its opening sound is never cut.
    const time = (startAt.word > 0 && cue.words?.[startAt.word]) || cue.start
    this.audio.currentTime = time
    this.before = time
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
    for (const [first, known] of this.tracks) {
      const holds = known.track?.spans?.some((span) => span.index === index) ?? (first <= index && index <= known.last)
      if (first === index || holds) return known
    }
    const last = this.long() ? this.lastTogether(index) : index
    const { pause } = this.options
    const meaning = !!this.teller
    const promise = this.long() ? this.makeSeveral(index, last) : this.make(this.items[index]!, pause, meaning)
    const made: Upcoming = { promise, last, pause, meaning }
    made.promise.then((track) => (made.track = track), () => {})
    this.tracks.set(index, made)
    return made
  }

  private async makeSeveral(first: number, last: number): Promise<Track> {
    const track = await this.makeLong(this.items.slice(first, last + 1), this.options.pause, !!this.teller)
    return { ...track, spans: track.spans?.map((span) => ({ ...span, index: span.index + first })) }
  }

  /** The last verse of a long track that begins with this one. */
  private lastTogether(first: number): number {
    const { pause } = this.options
    let seconds = 0
    let last = first
    for (; last < this.items.length; last++) {
      seconds += playingSeconds([this.items[last]!], { pause, repeats: 1, speed: 1 }) ?? 15
      if (seconds > LONG) break
    }
    return Math.max(first, last - 1)
  }

  private replaceCurrent(track: Track | undefined): void {
    const old = this.current
    this.current = track
    const stillListed = [...this.tracks.values()].some((upcoming) => upcoming.track === old)
    if (old && old !== track && !stillListed) URL.revokeObjectURL(old.url)
  }

  /** Keeps the next two verses ready, or the next long track, and lets go of the rest. */
  private prepareAhead(): void {
    const keep: number[] = []
    if (this.current?.spans) {
      const next = this.stale ? this.index + 1 : this.last + 1
      if (next < this.items.length) keep.push(next)
      else if (this.options.loop && (this.stale || !this.spanOf(0))) keep.push(0)
    } else for (let step = 1; step <= 2; step++) {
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
    const upcoming = this.tracks.get(index)
    if (upcoming && !upcoming.track) {
      for (const { lines } of this.items.slice(index, upcoming.last + 1)) for (const { source } of lines) if (source.kind === 'made') source.cancel()
    }
    upcoming?.promise.then(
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
    if ((state === 'playing') !== (this.state === 'playing')) this.company?.sound(state === 'playing')
    this.state = state
    // A voice that was stopped starts the meaning again, because not every device can go on from the middle.
    if (state !== 'playing') this.quiet()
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
    if (!this.long()) return
    // Otherwise iOS may show skipping by ten seconds in place of the next and previous verse.
    for (const action of ['seekbackward', 'seekforward'] as const) navigator.mediaSession.setActionHandler(action, null)
  }
}

let shared: Player | undefined
/** One player for the whole app, so that sound continues when the learner opens another page. */
export const sharedPlayer = () => (shared ??= new Player())
