import { startCarrying } from '../carry/carry'
import { dayOf } from './days'
import { emptyProgress, isKnown, type Day, type SavedEvent, type SavedProgress } from './format'
import { dueVerses, dueWords } from './schedule'
import { linkSettings } from './settings-link.svelte'
import { openStore, requestPersistence, stamp, type NewEvent, type ProgressStore } from './store'
import { stepsDone } from './path'
import { streak } from './streak'
import { findWord, lessonFor, practisedLast } from './verses'

const BACKUP_KEY = 'shloka-path-exported'

/** The learner's progress as the screens see it. It follows changes made in other tabs. */
class Progress {
  saved = $state.raw<SavedProgress>(emptyProgress())
  /** "unsaved" means this browser refused to save, so progress lasts only until the page closes. */
  state = $state<'loading' | 'ready' | 'unsaved'>('loading')
  today = $state<Day>(dayOf(Date.now()))
  store = $state.raw<ProgressStore>()

  done = $derived(stepsDone(this.saved.events))
  /** Words the text no longer has are left out. */
  due = $derived(dueWords(this.saved.events, this.today).filter(findWord))
  /** Verses to recite from memory again. They are listed on the page for learning by heart, not counted in `due`. */
  dueVerses = $derived(dueVerses(this.saved.events, this.today).filter(lessonFor))
  /** Id of the text practised last. */
  text = $derived(practisedLast(this.saved.events))
  streak = $derived(streak(this.saved.events, this.today))
  readings = $derived(this.saved.events.filter((event) => event.kind === 'reading' && event.text === 'vsn').length)

  #opening: Promise<void> | undefined
  #askedToKeep = false

  open(): Promise<void> {
    return (this.#opening ??= this.#open())
  }

  async #open() {
    // The app can stay open past midnight.
    const checkDay = () => { this.today = dayOf(Date.now()) }
    document.addEventListener('visibilitychange', checkDay)
    setInterval(checkDay, 60_000)
    try {
      const store = await openStore()
      this.saved = await store.read()
      store.subscribe(() => void store.read().then((saved) => (this.saved = saved)))
      this.store = store
      this.state = 'ready'
      linkSettings(store, () => this.saved.settings)
      startCarrying(store)
    } catch {
      this.state = 'unsaved'
    }
  }

  /** Saves one try. Rejects if it could not be saved, so that a screen never moves on as if it had been. */
  async record(event: NewEvent): Promise<SavedEvent> {
    await this.open()
    if (!this.store) {
      const kept = stamp(event, 0)
      this.saved = { ...this.saved, events: [...this.saved.events, kept] }
      return kept
    }
    const kept = await this.store.addEvent(event)
    this.saved = await this.store.read()
    if (!this.#askedToKeep) {
      this.#askedToKeep = true
      void requestPersistence()
    }
    return kept
  }
}

export const progress = new Progress()

const DAYS_BEFORE_REMINDER = 7

/** Whether to remind the learner to export: a week of practice that no recent file holds. */
export function needsBackup(events: readonly SavedEvent[], exportedAt: number): boolean {
  return new Set(events.filter((event) => isKnown(event) && event.at > exportedAt).map((event) => event.day)).size >= DAYS_BEFORE_REMINDER
}

/** When this browser last exported a file. It is about this device, so it is not part of the progress itself. */
export function lastExport(): number {
  try {
    return Number(localStorage.getItem(BACKUP_KEY)) || 0
  } catch {
    return 0
  }
}

export function noteExport(at: number): void {
  try {
    localStorage.setItem(BACKUP_KEY, String(at))
  } catch {
    // The reminder shows again, which does no harm.
  }
}
