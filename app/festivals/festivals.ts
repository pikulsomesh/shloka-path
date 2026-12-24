import { daysBetween, writeDate } from '../ekadashi/calendar'
import { festivalDays } from './days.svelte'
import { t } from '../lib/labels'

export type FestivalId =
  | 'bhishma-ashtami' | 'bhishma-ekadashi' | 'rama-navami' | 'narasimha-jayanti'
  | 'janmashtami' | 'vamana-jayanti' | 'gita-jayanti' | 'vaikuntha-ekadashi'
  | 'ramanuja-jayanti' | 'nammalvar' | 'andal-jayanti'

/** The day kept by one tradition, or by both. */
export interface Observed {
  by: 'all' | 'smarta' | 'vaishnava'
  /** YYYY-MM-DD. Two days when the rule does not settle which. */
  on: string[]
}

export interface Festival {
  id: FestivalId
  days: Observed[]
}

/** Every festival we have for the reader's city. Empty while they are being worked out. */
export const cityFestivals = (): Festival[] => festivalDays.list

const every = (festival: Festival): string[] => festival.days.flatMap(({ on }) => on).sort()
export const firstDay = (festival: Festival): string => every(festival)[0]!
export const lastDay = (festival: Festival): string => every(festival).at(-1)!

/** Festivals that are not over yet, soonest first. */
export const upcomingFestivals = (day: string, list = cityFestivals()): Festival[] =>
  list
    .filter((festival) => lastDay(festival) >= day)
    .map((festival) => ({ festival, first: firstDay(festival) }))
    .sort((a, b) => (a.first === b.first ? 0 : a.first < b.first ? -1 : 1))
    .map(({ festival }) => festival)

/** Festivals to speak of on Today: from the day before the first day to the last day. */
export const festivalsNear = (day: string, list = cityFestivals()): Festival[] =>
  upcomingFestivals(day, list).filter((festival) => daysBetween(day, firstDay(festival)) <= 1)

// labels
const traditions = {
  smarta: 'Smarta', vaishnava: 'Vaishnava',
}

/** "Smarta: Tue, Sep 22, 2026 or Wed, Sep 23, 2026". */
export const writeObserved = ({ by, on }: Observed, style: 'long' | 'short' = 'long'): string =>
  (by === 'all' ? '' : `${t(traditions[by])}: `) + on.map((day) => writeDate(day, style)).join(t(' or '))

export const isUnsettled = (festival: Festival): boolean => festival.days.some(({ on }) => on.length > 1)

/** "is today", "is tomorrow", "is in 12 days", or "is today for Vaishnavas" when the traditions keep different days. */
export function whenFestival(festival: Festival, day: string): string {
  const away = daysBetween(day, firstDay(festival))
  if (away > 1) return t`is in ${away} days`
  if (away === 1) return isUnsettled(festival) ? t('may be tomorrow') : t('is tomorrow')
  const today = festival.days.filter(({ on }) => on.includes(day))
  if (today.length === 0) return t('was yesterday for some, and is still to come for others')
  if (today.some(({ on }) => on.length > 1)) return t('may be today')
  const [only] = today
  return today.length === festival.days.length || only!.by === 'all' ? t('is today') : only!.by === 'smarta' ? t('is today for Smartas') : t('is today for Vaishnavas')
}
