import type { Place } from './calculate'
import { chosen, isDallas, type City } from './place.svelte'

/** Works out days for a place, from the first year to the last. It may be a generator. */
export type Work<T> = (firstYear: number, lastYear: number, place: Place) => Iterable<T>

export interface CityDays<T> {
  /** Empty until the days for the chosen city are ready. */
  readonly list: T[]
  readonly state: 'ready' | 'working' | 'failed'
}

/** Worked out again after an update, in case the rules changed, and at each new year. */
const version = () => `${__COMMIT__} ${new Date().getFullYear()}`
const storageKey = (kind: string) => `shloka-path-city-days-${kind}`

function kept<T>(kind: string, place: City): T[] | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(kind)) ?? '') as { version: string; place: City; list: T[] }
    if (saved.version === version() && JSON.stringify(saved.place) === JSON.stringify(place)) return saved.list
  } catch {
    // Nothing usable was kept, so the days are worked out.
  }
  return undefined
}

function keep<T>(kind: string, place: City, list: T[]): void {
  try {
    localStorage.setItem(storageKey(kind), JSON.stringify({ version: version(), place, list }))
  } catch {
    // Storage is blocked or full, so they are worked out again next time.
  }
}

/** Does the work in short turns, so that the page keeps answering on a slow phone. */
async function inTurns<T>(work: Iterable<T>, stopped: () => boolean): Promise<T[]> {
  const list: T[] = []
  let turn = performance.now()
  for (const item of work) {
    list.push(item)
    if (performance.now() - turn < 30) continue
    await new Promise((resolve) => setTimeout(resolve))
    if (stopped()) break
    turn = performance.now()
  }
  return list
}

/**
 * Days for the city the reader chose. Dallas comes from a stored file. Any other city is worked out on this device, for
 * this year and the next two, and kept so that it opens at once the next time.
 *
 * @param kind names what is kept, such as "ekadashi"
 * @param load brings in the calculation, with import(), only when it is needed
 */
export function daysFor<T>(kind: string, forDallas: T[], load: () => Promise<Work<T>>): CityDays<T> {
  const ready = (place: City) => (isDallas(place) ? forDallas : kept<T>(kind, place))
  const first = ready(chosen.place)
  let days = $state.raw<{ list: T[]; state: CityDays<T>['state'] }>({ list: first ?? [], state: first ? 'ready' : 'working' })
  let latest = 0

  async function follow(place: City) {
    const mine = ++latest
    const list = ready(place)
    if (list) {
      days = { list, state: 'ready' }
      return
    }
    days = { list: [], state: 'working' }
    try {
      const work = await load()
      const year = new Date().getFullYear()
      const list = await inTurns(work(year, year + 2, place), () => mine !== latest)
      if (mine !== latest) return
      keep(kind, place, list)
      days = { list, state: 'ready' }
    } catch {
      if (mine === latest) days = { list: [], state: 'failed' }
    }
  }

  $effect.root(() => {
    $effect(() => void follow(chosen.place))
  })

  return {
    get list() {
      return days.list
    },
    get state() {
      return days.state
    },
  }
}
