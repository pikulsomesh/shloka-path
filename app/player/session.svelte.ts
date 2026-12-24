import { between, describeRange, setsOfTen, type PlayerItem } from './catalog'
import { Drone } from './drone'
import { canSpeak, Teller } from './speak'
import { listItems, readyLists, type PlayList } from './lists'
import { sharedPlayer, type PlayerOptions } from './player.svelte'
import { KEY, loadPreferences, plain, savePreferences, type ChoiceKind, type Preferences } from './preferences'
import { playingSeconds } from './sound'
import { deviceVoice } from '../device-voice/device-voice.svelte'
import { voices } from '../voice/voices.svelte'
import { catalog, firstVerse, inChosenVoice } from './source'
import { t } from '../lib/labels'

const { items } = catalog
/** The texts that can be played whole, in reading order. */
export const texts = [...new Map(items.map(({ verse }) => [verse.text.id, verse.text])).values()]
/** The texts that have something to hear, for making a list. */
export const heardTexts = () => texts.filter(({ id, sanskrit }) => (deviceVoice.on && sanskrit) || items.some((item) => item.verse.text.id === id && item.lines.length > 0))
export const ready = readyLists(items)
export const sets = setsOfTen(items.map((item) => item.verse))

/** The learner's choices, shared by Listen and Drive and remembered on the device. */
class Session {
  readonly player = sharedPlayer()
  preferences = $state.raw<Preferences>(this.repair(loadPreferences()))

  /** Minutes on the sleep timer. Zero is off. */
  sleep = $state(0)

  /** Whose playlist is in the player. A lesson has its own way of playing. */
  private owner: 'listen' | 'lesson' = 'listen'
  private drone: Drone | undefined
  private voice: Teller | undefined

  constructor() {
    this.player.configure(this.how)
    // Another tab or another device changed the lists or the places, or everything was deleted.
    addEventListener('storage', ({ key }) => {
      if (key !== KEY && key !== null) return
      const { lists, places } = loadPreferences()
      this.preferences = this.repair({ ...this.preferences, lists, places })
    })
  }

  // Getters, not $derived: the session outlives the screen that creates it, and a $derived stops with its screen.
  get chosen(): PlayerItem[] {
    const verses = this.chosenVerses
    return voices.chosen || deviceVoice.on ? verses.map(inChosenVoice) : verses
  }

  private get chosenVerses(): PlayerItem[] {
    const { kind, text, from, to } = this.preferences
    if (kind === 'list') return this.list ? listItems(items, this.list) : []
    return kind === 'whole' ? items.filter((item) => item.verse.text.id === text) : between(items, from, to)
  }

  /** The chosen list, which is one of the listener's own or a ready-made one. */
  get list(): PlayList | undefined {
    return [...this.preferences.lists, ...ready].find(({ id }) => id === this.preferences.list)
  }

  /** How the choice plays. A list of the listener's own remembers its own way. */
  get how(): PlayerOptions {
    return (this.preferences.kind === 'list' && this.list?.how) || this.preferences
  }

  get playable(): PlayerItem[] {
    return this.chosen.filter((item) => item.lines.length > 0)
  }

  /** Lines among the chosen verses that have no sound. */
  get missing(): number {
    return this.chosen.reduce((sum, item) => sum + item.verse.lines.length - item.lines.length, 0)
  }

  /** What is chosen, such as "Viṣṇu Sahasranāma" or "The thousand names, verses 1 to 10". */
  get title(): string {
    if (this.preferences.kind === 'list') return this.list?.name ?? ''
    const first = this.chosen[0]
    if (!first) return ''
    return this.preferences.kind === 'whole' ? first.verse.text.title : describeRange(first.verse, this.chosen.at(-1)!.verse)
  }

  /** Where Play begins. Only a whole text is continued from where the listener stopped. */
  get place(): number {
    const { kind, text, places } = this.preferences
    return kind === 'whole' ? Math.max(0, this.playable.findIndex((item) => item.verse.id === places[text])) : 0
  }

  /** Seconds left to hear from there. */
  get length(): number | undefined {
    // Nobody can say how long the device's voice takes.
    if (this.preferences.spoken) return undefined
    return playingSeconds(this.playable.slice(this.place), this.how)
  }

  start(from = this.place): void {
    const { kind, text } = this.preferences
    const asleepAt = this.player.active ? this.player.sleepAt : undefined
    this.owner = 'listen'
    this.player.configure(this.how)
    this.player.accompany(this.company)
    this.player.readMeanings(this.teller)
    this.teller?.prepare()
    this.player.start(this.playable, from, kind === 'whole' ? (item) => this.remember(text, item) : undefined)
    this.player.sleepAfter(this.sleep)
    // Starting a verse again must not give the timer a new full length.
    if (asleepAt !== undefined) this.player.sleepAt = asleepAt
  }

  /** Plays one verse for a lesson, which leaves the listener's own choices alone. */
  startLesson(item: PlayerItem): void {
    this.owner = 'lesson'
    this.player.configure(this.preferences.lesson)
    this.player.accompany(undefined)
    this.player.readMeanings(undefined)
    this.player.start([item])
  }

  /** Plays verses that are in none of the texts here, such as a chapter of a long book, from one of them to the last. */
  playHere(verses: PlayerItem[], from: number, speed = this.preferences.speed): void {
    this.owner = 'lesson'
    this.player.configure({ ...plain, speed })
    this.player.accompany(undefined)
    this.player.readMeanings(undefined)
    this.player.start(verses, from)
  }

  /** Plays a whole text, whatever was chosen before. Without an id it is the first text. */
  playWhole(text = texts[0]!.id): void {
    this.chooseText(text)
    this.start()
  }

  /** The timer runs from now, or from the next start. It is not remembered for another day. */
  setSleep(minutes: number): void {
    this.sleep = minutes
    if (this.player.active) this.player.sleepAfter(minutes)
  }

  /** Whose voice plays. What is playing stops, because it is in another voice. */
  chooseVoice(id: string): void {
    this.player.stop()
    voices.choose(id)
  }

  showMeanings(meanings: boolean): void {
    this.save({ ...this.preferences, meanings })
  }

  private get company(): Drone | undefined {
    return this.preferences.drone ? (this.drone ??= new Drone()) : undefined
  }

  /** The drone starts and stops at once. Must be called from a tap. */
  useDrone(drone: boolean): void {
    this.save({ ...this.preferences, drone })
    if (this.owner === 'listen') this.player.accompany(this.company)
  }

  private get teller(): Teller | undefined {
    return this.preferences.spoken && canSpeak() ? (this.voice ??= new Teller()) : undefined
  }

  /** Meanings are read from the next verse on. Must be called from a tap. */
  speakMeanings(spoken: boolean): void {
    this.save({ ...this.preferences, spoken })
    if (this.owner !== 'listen') return
    this.player.readMeanings(this.teller)
    if (this.player.active) this.teller?.prepare()
  }

  chooseText(text: string): void {
    this.player.stop()
    this.save(this.repair({ ...this.preferences, kind: 'whole', text }))
  }

  private remember(text: string, item: PlayerItem | undefined): void {
    const { [text]: _, ...others } = this.preferences.places
    this.save({ ...this.preferences, places: item ? { ...others, [text]: item.verse.id } : others })
  }

  /** How it plays. This can change while a verse is playing. */
  adjust(change: Partial<Pick<Preferences, 'speed' | 'repeats' | 'pause' | 'loop'>>): void {
    const { kind, lists } = this.preferences
    const own = kind === 'list' && this.list?.how
    if (own) this.save({ ...this.preferences, lists: lists.map((list) => (list.id === this.list!.id ? { ...list, how: { ...own, ...change } } : list)) })
    else this.save({ ...this.preferences, ...change })
    if (this.owner !== 'listen') return
    this.player.configure(this.how)
    // Other pauses make another track, so the verse begins again.
    if (change.pause && this.player.active) this.start(this.player.index)
  }

  adjustLesson(change: Partial<PlayerOptions>): void {
    this.save({ ...this.preferences, lesson: { ...this.preferences.lesson, ...change } })
    if (this.owner !== 'lesson') return
    this.player.configure(this.preferences.lesson)
    if (change.pause && this.player.active) this.startLesson(this.player.item!)
  }

  chooseList(id: string): void {
    this.player.stop()
    this.save(this.repair({ ...this.preferences, kind: 'list', list: id }))
  }

  /** Makes an empty list and chooses it. */
  newList(): void {
    const { lists } = this.preferences
    const list: PlayList = { id: `own-${Date.now()}`, name: t`My list ${lists.length + 1}`, parts: [], how: plain }
    this.player.stop()
    this.save({ ...this.preferences, kind: 'list', list: list.id, lists: [...lists, list] })
  }

  changeList(list: PlayList): void {
    const { lists } = this.preferences
    this.save({ ...this.preferences, lists: lists.map((old) => (old.id === list.id ? list : old)) })
  }

  removeList(id: string): void {
    this.player.stop()
    this.save(this.repair({ ...this.preferences, lists: this.preferences.lists.filter((list) => list.id !== id) }))
  }

  /** What to play. A new choice ends the old playlist. */
  choose(from: string, to: string, kind: ChoiceKind = this.preferences.kind): void {
    this.player.stop()
    this.save(this.repair({ ...this.preferences, kind, from, to }))
  }

  private save(preferences: Preferences): void {
    this.preferences = preferences
    savePreferences(preferences)
  }

  /** Fits the saved verses to the kind of choice, and to the verses that exist now. */
  private repair(preferences: Preferences): Preferences {
    const { kind } = preferences
    if (kind === 'whole') {
      return { ...preferences, text: (texts.find(({ id }) => id === preferences.text) ?? texts[0])?.id ?? '' }
    }
    if (kind === 'list') {
      const known = [...preferences.lists, ...ready]
      return { ...preferences, list: (known.find(({ id }) => id === preferences.list) ?? known[0])?.id ?? '' }
    }
    const position = items.findIndex((item) => item.verse.id === preferences.from)
    const first = items.findIndex((item) => item.verse.id === firstVerse)
    const from = position >= 0 ? position : Math.max(0, first)
    const id = (index: number) => items[index]?.verse.id ?? ''
    if (kind === 'one') return { ...preferences, from: id(from), to: id(from) }
    const set = sets.find((candidate) => holds(between(items, candidate.from, candidate.to), id(from)))
    if (kind === 'ten') return { ...preferences, from: set?.from ?? '', to: set?.to ?? '' }
    const toExists = position >= 0 && items.some((item) => item.verse.id === preferences.to)
    return { ...preferences, from: id(from), to: toExists ? preferences.to : (set?.to ?? id(from)) }
  }
}

const holds = (list: PlayerItem[], id: string) => list.some((item) => item.verse.id === id)

let shared: Session | undefined
export const playerSession = () => (shared ??= new Session())
