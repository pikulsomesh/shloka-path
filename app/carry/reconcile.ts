import type { SavedEvent, SavedProgress } from '../progress/format'

/** What a browser keeps, as text. A name that is missing has no value. */
export type Entries = ReadonlyMap<string, string>

/** The values that were last the same: in the saved progress, and as this browser wrote them. */
export interface Agreed {
  stored: string | null
  local: string | null
}

export interface Stored {
  value: string | null
  at: number
}

export interface Plan {
  /** Changes from another device, to write into this browser. */
  receive: Map<string, string | null>
  /** Changes made in this browser, to add to the saved progress. */
  send: Map<string, string | null>
  agreed: Record<string, Agreed>
}

/** The names kept as settings, along with "listening/<text id>". Each has one value, and the newest wins. */
export const single = ['readingPlace', 'ekadashiPlace', 'ekadashiView', 'ekadashiKeeps'] as const
/** Where listening stopped in one text. Each text has its own, so that two devices never lose each other's places. */
export const LISTENING = 'listening/'
export type Single = (typeof single)[number]
export const isSingle = (name: string): boolean => (single as readonly string[]).includes(name) || name.startsWith(LISTENING)

const textOrNull = (value: unknown): value is string | null => value === null || typeof value === 'string'

/** The newest value of everything in the saved progress that belongs in the browser. */
export function storedEntries({ events, settings }: SavedProgress): Map<string, Stored> {
  const found = new Map<string, Stored>()
  // Events are in order of time.
  for (const event of events) {
    if (isKeep(event)) found.set(event.name, { value: event.value, at: event.at })
  }
  for (const [name, setting] of Object.entries(settings)) {
    if (isSingle(name) && textOrNull(setting.value)) found.set(name, { value: setting.value, at: setting.at })
  }
  return found
}

export const isKeep = (event: SavedEvent): event is SavedEvent & { name: string; value: string | null } =>
  event.kind === 'keep' && typeof event.name === 'string' && !isSingle(event.name) && textOrNull(event.value)

/**
 * For an exported file: only what is kept now, without what was taken off again. Importing a file must never remove
 * anything.
 */
export function withoutRemoved(saved: SavedProgress): SavedProgress {
  const latest = new Map(saved.events.filter(isKeep).map((event) => [event.name, event]))
  return { ...saved, events: saved.events.filter((event) => !isKeep(event) || (event.value !== null && latest.get(event.name) === event)) }
}

/**
 * Compares three things: what this browser has, what the saved progress has, and what they last agreed on. That tells
 * a change made here from one that came from another device. `wait` names what is not to be sent yet, and for that
 * a change from another device goes first.
 */
export function reconcile(
  local: Entries, stored: ReadonlyMap<string, Stored>, before: Readonly<Record<string, Agreed>>, wait: (name: string) => boolean = () => false,
): Plan {
  const plan: Plan = { receive: new Map(), send: new Map(), agreed: {} }
  for (const name of new Set([...local.keys(), ...stored.keys(), ...Object.keys(before)])) {
    const here = local.get(name) ?? null
    const there = stored.get(name)?.value ?? null
    const agreed = before[name]
    const changedHere = here !== (agreed?.local ?? null)
    const changedThere = there !== (agreed?.stored ?? null)
    if (here === there) {
      if (here !== null) plan.agreed[name] = { stored: there, local: here }
    } else if (changedHere && (agreed || there === null) && !(wait(name) && changedThere)) {
      if (agreed) plan.agreed[name] = agreed
      if (!wait(name)) plan.send.set(name, here)
    } else if (changedThere) {
      plan.receive.set(name, there)
    } else if (agreed) {
      plan.agreed[name] = agreed
    }
  }
  return plan
}
