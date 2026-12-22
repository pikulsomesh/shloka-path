import { between, describeRange, setsOfTen, type PlayerItem } from './catalog'
import { sharedPlayer } from './player.svelte'
import { loadPreferences, savePreferences, type ChoiceKind, type Preferences } from './preferences'
import { playingSeconds } from './sound'
import { catalog, firstVerse } from './source'

const { items } = catalog
/** The texts that can be played whole, in reading order. */
export const texts = [...new Map(items.map(({ verse }) => [verse.text.id, verse.text])).values()]
export const sets = setsOfTen(items.map((item) => item.verse))

/** The learner's choices, shared by Listen and Drive and remembered on the device. */
class Session {
  readonly player = sharedPlayer()
  preferences = $state.raw<Preferences>(this.repair(loadPreferences()))

  /** Minutes on the sleep timer. Zero is off. */
  sleep = $state(0)

  constructor() {
    this.player.configure(this.preferences)
  }

  // Getters, not $derived: the session outlives the screen that creates it, and a $derived stops with its screen.
  get chosen(): PlayerItem[] {
    const { kind, text, from, to } = this.preferences
    return kind === 'whole' ? items.filter((item) => item.verse.text.id === text) : between(items, from, to)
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
    return playingSeconds(this.playable.slice(this.place), this.preferences)
  }

  start(from = this.place): void {
    const { kind, text } = this.preferences
    this.player.start(this.playable, from, kind === 'whole' ? (item) => this.remember(text, item) : undefined)
    this.player.sleepAfter(this.sleep)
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

  showMeanings(meanings: boolean): void {
    this.save({ ...this.preferences, meanings })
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
    this.save({ ...this.preferences, ...change })
    this.player.configure(this.preferences)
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
