import dates from '../../content/ekadashi/dallas.json'
import { daysFor } from '../almanac/days.svelte'
import type { Ekadashi } from './calendar'

/** Ekadashis for the reader's city. For Dallas they run from 2026 to 2040, and are made by tools/ekadashi/write.ts. */
export const ekadashiDays = daysFor<Ekadashi>('ekadashi', dates as Ekadashi[], async () => (await import('../almanac/calculate')).ekadashis)
