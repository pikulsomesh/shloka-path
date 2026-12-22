import type { SavedEvent, Setting } from '../progress/format'

/** What is kept once per person. Practice is kept separately, one record per calendar day. */
export interface CloudAccount {
  schema: number
  clearedAt: number
  settings: Record<string, Setting>
}

export interface CloudDay {
  day: string
  events: SavedEvent[]
  /** Server time of the last change, in milliseconds. */
  updatedAt: number
}

/** One signed-in person's record. Every change is atomic, so two devices can write at the same time. */
export interface Cloud {
  /** Creates the account record if there is none. Only called when the learner signs in. */
  join(): Promise<void>
  /** Resolves to undefined, and changes nothing, if the account was deleted. */
  changeAccount(change: (account: CloudAccount) => CloudAccount): Promise<CloudAccount | undefined>
  daysChangedSince(time: number): Promise<CloudDay[]>
  /** Returning no events removes the day. */
  changeDay(day: string, change: (events: SavedEvent[]) => SavedEvent[]): Promise<SavedEvent[]>
  deleteEverything(): Promise<void>
}
