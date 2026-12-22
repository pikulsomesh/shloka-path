// Works out Ekadashi fasting days for one place, on the device or for the stored files. The rules are explained in docs/ekadashi.md.
// This is large, so the app loads it with import() and only when it is needed.
import * as Astronomy from 'astronomy-engine'
import type { Ekadashi, Reason, Window } from '../ekadashi/calendar.ts'

const MINUTE = 60_000
const DAY = 86_400_000
/** Arunodaya, the last part of the night: 4 ghatikas of 24 minutes. */
const ARUNODAYA = 96 * MINUTE
/** A shorter time than this for breaking a fast is passed over for the next one. */
const SHORTEST = 10 * MINUTE

const EKADASHI = 11
const DVADASHI = 12
const TRAYODASHI = 13

export interface Place {
  latitude: number
  longitude: number
  timeZone: string
  /** Moves every sunrise by this many milliseconds, to see whether a date depends on it. */
  sunriseShift?: number
}

export const DALLAS: Place = { latitude: 32.7767, longitude: -96.797, timeZone: 'America/Chicago' }

/** [bright half, dark half] for each month from Chaitra to Phalguna, with months ending at the new moon. */
const NAMES: [string, string][] = [
  ['Kāmadā', 'Varūthinī'], ['Mohinī', 'Aparā'], ['Nirjalā', 'Yoginī'], ['Devaśayanī', 'Kāmikā'],
  ['Śrāvaṇa Putradā', 'Ajā'], ['Parivartinī', 'Indirā'], ['Pāpāṅkuśā', 'Ramā'], ['Prabodhinī', 'Utpannā'],
  ['Mokṣadā', 'Saphalā'], ['Pauṣa Putradā', 'Ṣaṭtilā'], ['Jayā', 'Vijayā'], ['Āmalakī', 'Pāpamocanī'],
]
const EXTRA_MONTH_NAMES: [string, string] = ['Padminī', 'Paramā']

/** Moon minus sun, in degrees from 0 to 360. Each tithi is 12 degrees. */
export const elongation = (time: number) => Astronomy.MoonPhase(new Date(time))

/** Tithi at an instant, counted within its half of the month, from 1 to 15. */
export const tithiAt = (time: number) => (Math.floor(elongation(time) / 12) % 15) + 1

export function whenElongation(degrees: number, from: number, days: number): number {
  const found = Astronomy.SearchMoonPhase(degrees, new Date(from), days)
  if (!found) throw new Error(`The moon does not reach ${degrees} degrees within ${days} days of ${new Date(from).toISOString()}`)
  return found.date.getTime()
}

/** Lahiri ayanamsa, to well under a minute of arc in this century. */
export function ayanamsa(time: number): number {
  const centuries = (time - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY)
  return 23.85709 + 1.396971 * centuries + 0.0003086 * centuries ** 2
}

/** Sidereal sign of the sun, 0 for Mesha to 11 for Mina. */
export function sunSign(time: number): number {
  const longitude = Astronomy.SunPosition(new Date(time)).elon - ayanamsa(time)
  return Math.floor((((longitude % 360) + 360) % 360) / 30)
}

/** The lunar month, new moon to new moon, that holds an instant. It is extra if the sun enters no new sign in it. */
export function lunarMonth(time: number): { index: number; extra: boolean } {
  const start = whenElongation(0, time, -31)
  const end = whenElongation(0, time, 31)
  const sign = sunSign(start)
  return { index: (sign + 1) % 12, extra: sign === sunSign(end) }
}

const clocks = new Map<string, Intl.DateTimeFormat>()

/** Local date and time to the minute, as YYYY-MM-DDTHH:MM. */
function localTime(time: number, { timeZone }: Place): string {
  let clock = clocks.get(timeZone)
  if (!clock) {
    clock = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    })
    clocks.set(timeZone, clock)
  }
  const part = Object.fromEntries(clock.formatToParts(time).map(({ type, value }) => [type, value]))
  return `${part['year']}-${part['month']}-${part['day']}T${part['hour']}:${part['minute']}`
}

/** Calendar date at a place, as YYYY-MM-DD. */
export const localDate = (time: number, place: Place): string => localTime(time, place).slice(0, 10)

export function sunsetAfter(time: number, place: Place): number {
  const observer = new Astronomy.Observer(place.latitude, place.longitude, 0)
  const found = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, new Date(time), 2)
  if (!found) throw new Error('No sunset')
  return found.date.getTime()
}

/** First sunrise after an instant: upper edge of the sun, with refraction, level horizon. */
export function sunriseAfter(time: number, place: Place): number {
  const observer = new Astronomy.Observer(place.latitude, place.longitude, 0)
  const shift = place.sunriseShift ?? 0
  const found = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, new Date(time - shift), 2)
  if (!found) throw new Error('No sunrise')
  return found.date.getTime() + shift
}

/** Fasting days, each given by the instant of its sunrise. */
interface Observance {
  smarta: number
  vaishnava: number
  reason?: Reason
}

/** Ekadashi that begins and ends at the given instants, observed at a place. */
export function observe(begins: number, ends: number, place: Place): Observance {
  const next = sunriseAfter(begins, place)
  const following = sunriseAfter(next + DAY / 2, place)
  const previous = sunriseAfter(next - 1.5 * DAY, place)
  const third = sunriseAfter(following + DAY / 2, place)

  let smarta: number
  let vaishnava: number
  let reason: Reason | undefined
  if (ends <= next) {
    // Ekadashi falls between two sunrises.
    smarta = previous
    vaishnava = next
    reason = 'no-sunrise'
  } else if (ends > following) {
    // Both fast on the second day, unless Dvadashi would be over before that fast can be broken.
    vaishnava = following
    if (tithiAt(third) === DVADASHI) {
      smarta = following
    } else {
      smarta = next
      reason = 'two-sunrises'
    }
  } else if (begins > next - ARUNODAYA) {
    smarta = next
    vaishnava = following
    reason = 'dashami-before-dawn'
  } else if (tithiAt(following) === DVADASHI && tithiAt(third) === DVADASHI) {
    smarta = next
    vaishnava = following
    reason = 'long-dvadashi'
  } else if (tithiAt(following) === TRAYODASHI) {
    // The fast must be broken in Dvadashi, which is over by the next sunrise.
    smarta = previous
    vaishnava = next
    reason = 'short-dvadashi'
  } else {
    smarta = vaishnava = next
  }

  return { smarta, vaishnava, reason }
}

/**
 * When to break a fast: on the next day, after sunrise and after the first quarter of Dvadashi (Hari Vasara), and before
 * Dvadashi ends if it lasts past sunrise. Vaishnavas have the first third of the daylight. Smartas have the first fifth,
 * or the fourth fifth if the quarter ends too late for that, because midday is avoided. If neither fits, any time from
 * the end of the quarter to sunset or the end of Dvadashi is given.
 */
function breakFast(fastSunrise: number, dvadashi: number, place: Place, tradition: 'smarta' | 'vaishnava'): Window {
  const sunrise = sunriseAfter(fastSunrise + DAY / 2, place)
  const sunset = sunsetAfter(sunrise, place)
  const dvadashiEnds = whenElongation((Math.round(elongation(dvadashi) / 12) * 12 + 12) % 360, dvadashi + DAY / 2, 2)
  const earliest = Math.max(sunrise, dvadashi + (dvadashiEnds - dvadashi) / 4)
  const latest = dvadashiEnds > sunrise ? Math.min(dvadashiEnds, sunset) : sunset
  const part = (share: number) => sunrise + (sunset - sunrise) * share

  const windows = tradition === 'vaishnava' ? [[0, 1 / 3]] : [[0, 1 / 5], [3 / 5, 4 / 5]]
  let chosen: [number, number] = [earliest, latest]
  for (const [from, to] of windows) {
    const start = Math.max(earliest, part(from!))
    const end = Math.min(latest, part(to!))
    if (end - start >= SHORTEST) {
      chosen = [start, end]
      break
    }
  }
  // Rounded inwards, so that both times are inside the window.
  return [localTime(Math.ceil(chosen[0] / MINUTE) * MINUTE, place), localTime(Math.floor(chosen[1] / MINUTE) * MINUTE, place)]
}

/**
 * True when the dates depend on a few minutes, so another careful calendar may differ. Calendars that use the middle of
 * the sun put sunrise about 4 minutes later than we do, and calculated tithi times can differ by a minute or two.
 */
function isClose(begins: number, ends: number, place: Place, chosen: Observance): boolean {
  return [-5, 5].some((minutes) => {
    const other = observe(begins, ends, { ...place, sunriseShift: minutes * MINUTE })
    const moved = (day: 'smarta' | 'vaishnava') => localDate(other[day], place) !== localDate(chosen[day], place)
    return moved('smarta') || moved('vaishnava')
  })
}

/**
 * True when the full or new moon day that follows covers two sunrises (Pakshavardhini). ISKCON then moves the fast to the
 * day after Ekadashi. Other Vaishnava calendars we read do not.
 */
function longMoonDay(ends: number, place: Place): boolean {
  const moon = (Math.round(elongation(ends) / 12) * 12 + 36) % 360
  const from = whenElongation(moon, ends + DAY, 4)
  const first = sunriseAfter(from, place)
  return whenElongation((moon + 12) % 360, from + DAY / 2, 2) > sunriseAfter(first + DAY / 2, place)
}

/** Every Ekadashi whose tithi begins in the given years. */
export function* ekadashis(firstYear: number, lastYear: number, place: Place): Generator<Ekadashi> {
  const stop = Date.UTC(lastYear + 1, 0, 1)
  let time = Date.UTC(firstYear, 0, 1) - 2 * DAY
  for (;;) {
    const half = Math.floor(elongation(time) / 180)
    const inHalf = elongation(time) - half * 180
    const target = (inHalf < 120 ? half : 1 - half) * 180 + (EKADASHI - 1) * 12
    const begins = whenElongation(target, time, 17)
    const ends = whenElongation(target + 12, begins, 2)
    if (begins >= stop) return
    const month = lunarMonth(begins)
    const dark = target >= 180 ? 1 : 0
    const chosen = observe(begins, ends, place)
    const vaishnava = localDate(chosen.vaishnava, place)
    yield {
      name: month.extra ? EXTRA_MONTH_NAMES[dark] : NAMES[month.index]![dark],
      smarta: localDate(chosen.smarta, place),
      vaishnava,
      breakFast: {
        smarta: breakFast(chosen.smarta, ends, place, 'smarta'),
        vaishnava: breakFast(chosen.vaishnava, ends, place, 'vaishnava'),
      },
      ...(chosen.reason && { reason: chosen.reason }),
      ...(tithiAt(chosen.vaishnava) === EKADASHI && longMoonDay(ends, place) && {
        iskcon: localDate(sunriseAfter(chosen.vaishnava + DAY / 2, place), place),
      }),
      ...(isClose(begins, ends, place, chosen) && { close: true }),
    }
    time = ends + DAY
  }
}
