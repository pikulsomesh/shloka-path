import { between, setsOfTen, type PlayerItem } from './catalog'
import { sharedPlayer } from './player.svelte'
import { loadPreferences, savePreferences, type ChoiceKind, type Preferences } from './preferences'
import { catalog, firstVerse } from './source'

const { items } = catalog
export const sets = setsOfTen(items.map((item) => item.verse))

/** The learner's choices, shared by Listen and Drive and remembered on the device. */
class Session {
  readonly player = sharedPlayer()
  preferences = $state.raw<Preferences>(this.repair(loadPreferences()))

  constructor() {
    this.player.configure(this.preferences)
  }

  // Getters, not $derived: the session outlives the screen that creates it, and a $derived stops with its screen.
  get chosen(): PlayerItem[] {
    return between(items, this.preferences.from, this.preferences.to)
  }

  get playable(): PlayerItem[] {
    return this.chosen.filter((item) => item.lines.length > 0)
  }

  /** Lines among the chosen verses that have no sound. */
  get missing(): number {
    return this.chosen.reduce((sum, item) => sum + item.verse.lines.length - item.lines.length, 0)
  }

  start(): void {
    this.player.start(this.chosen)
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
