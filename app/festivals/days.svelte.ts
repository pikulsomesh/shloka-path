import dates from '../../content/festivals/dallas.json'
import { daysFor } from '../almanac/days.svelte'
import type { Festival } from './festivals'

/** Festivals for the reader's city. For Dallas they run from 2026 to 2040, and are made by tools/festivals/write.ts. */
export const festivalDays = daysFor<Festival>('festivals', dates as Festival[], async () => (await import('./calculate')).festivals)
