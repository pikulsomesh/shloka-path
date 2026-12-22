// Works out festival days for one place, with the sun, moon and places of the Ekadashi dates. The rules are explained in docs/festivals.md.
import type { Festival, FestivalId, Observed } from './festivals.ts'
import { ekadashis, localDate, lunarMonth, sunriseAfter, sunsetAfter, sunSign, whenElongation, type Place } from '../almanac/calculate.ts'

const MINUTE = 60_000
const DAY = 86_400_000
/** Two careful calendars can put sunrise and lunar days this far apart. */
const MARGIN = 5 * MINUTE
const DHANU = 8

/** The part of a day that must hold the lunar day, from the sunrise that begins the day. */
type Moment = (sunrise: number, place: Place) => [from: number, to: number]

const atSunrise: Moment = (sunrise) => [sunrise, sunrise]
const atSunset: Moment = (sunrise, place) => {
  const sunset = sunsetAfter(sunrise, place)
  return [sunset, sunset]
}
/** The third of five equal parts of the daylight. */
const atMidday: Moment = (sunrise, place) => {
  const fifth = (sunsetAfter(sunrise, place) - sunrise) / 5
  return [sunrise + 2 * fifth, sunrise + 3 * fifth]
}
/** The eighth of fifteen equal parts of the night. */
const atMidnight: Moment = (sunrise, place) => {
  const sunset = sunsetAfter(sunrise, place)
  const part = (sunriseAfter(sunset, place) - sunset) / 15
  return [sunset + 7 * part, sunset + 8 * part]
}

interface Rule {
  id: FestivalId
  /** Lunar month, new moon to new moon, from 0 for Chaitra. */
  month: number
  /** Lunar day from 1 to 30, counted from the new moon. */
  tithi: number
  smarta: Moment
  /** Left out where no Vaishnava temple calendar we read lists the festival. */
  vaishnava?: Moment
  /** When the lunar day covers the Smarta moment on neither day, or barely, sunrise decides. */
  thenSunrise?: true
}

const RULES: Rule[] = [
  { id: 'rama-navami', month: 0, tithi: 9, smarta: atMidday, vaishnava: atSunrise },
  { id: 'narasimha-jayanti', month: 1, tithi: 14, smarta: atSunset, vaishnava: atSunrise },
  { id: 'janmashtami', month: 4, tithi: 23, smarta: atMidnight, vaishnava: atSunrise, thenSunrise: true },
  { id: 'vamana-jayanti', month: 5, tithi: 12, smarta: atMidday, vaishnava: atSunrise },
  { id: 'bhishma-ashtami', month: 10, tithi: 8, smarta: atMidday },
]

/**
 * The day on which a lunar day covers the given moment. Two days are returned when it does so on both or on neither, or
 * when a few minutes decide, because calendars then differ and we have no one rule to go by.
 */
function daysWith(begins: number, ends: number, moment: Moment, place: Place, thenSunrise = false): string[] {
  const days: { date: string; from: number; to: number }[] = []
  // One day more at each end than the lunar day can touch.
  for (let sunrise = sunriseAfter(begins - 2 * DAY, place); sunrise < ends + DAY; sunrise = sunriseAfter(sunrise + DAY / 2, place)) {
    const [from, to] = moment(sunrise, place)
    days.push({ date: localDate(sunrise, place), from, to })
  }
  const holding = (margin: number) => days.filter(({ from, to }) => begins - margin <= to && ends + margin > from)
  const [surely, perhaps] = [holding(-MARGIN), holding(MARGIN)]
  if (perhaps.length > 1 || surely.length === 1) return perhaps.map(({ date }) => date)
  if (surely.length === 0 && thenSunrise) return daysWith(begins, ends, atSunrise, place)
  // The moment comes just before the lunar day begins, or as it does, and again just after it ends.
  const after = days.findIndex(({ from }) => from >= ends - MARGIN)
  return days.slice(after - 1, after + 1).map(({ date }) => date)
}

/** Every festival whose lunar day begins in the given years. Those on an Ekadashi come last, so sort them by date. */
export function* festivals(firstYear: number, lastYear: number, place: Place): Generator<Festival> {
  const stop = Date.UTC(lastYear + 1, 0, 1)
  let newMoon = whenElongation(0, Date.UTC(firstYear, 0, 1), -31)
  while (newMoon < stop) {
    const month = lunarMonth(newMoon + DAY)
    for (const rule of month.extra ? [] : RULES.filter(({ month: index }) => index === month.index)) {
      const degrees = (rule.tithi - 1) * 12
      const begins = whenElongation(degrees, newMoon + (rule.tithi - 3) * DAY, 6)
      const ends = whenElongation(degrees + 12, begins, 2)
      if (begins < Date.UTC(firstYear, 0, 1) || begins >= stop) continue
      const smarta = daysWith(begins, ends, rule.smarta, place, rule.thenSunrise)
      const vaishnava = rule.vaishnava && daysWith(begins, ends, rule.vaishnava, place)
      yield { id: rule.id, days: together(smarta, vaishnava) }
    }
    newMoon = whenElongation(0, newMoon + 25 * DAY, 10)
  }

  // These are Ekadashis, so their days are the fasting days that the Ekadashi page gives.
  for (const day of ekadashis(firstYear, lastYear, place)) {
    const days = together([day.smarta], [day.vaishnava])
    if (day.name === 'Jayā') yield { id: 'bhishma-ekadashi', days }
    if (day.name === 'Mokṣadā') yield { id: 'gita-jayanti', days }
    if (isVaikuntha(day.name, day.vaishnava)) yield { id: 'vaikuntha-ekadashi', days }
  }
}

/** The bright Ekadashi while the sun is in Dhanu. Left out if the sun changes sign within a day of it, as calendars may then differ. */
const isVaikuntha = (name: string, day: string) =>
  (name === 'Mokṣadā' || name === 'Pauṣa Putradā') && [-1, 0, 1].every((days) => sunSign(Date.parse(`${day}T18:00Z`) + days * DAY) === DHANU)

/** One line for everyone when both traditions keep the same day. */
function together(smarta: string[], vaishnava?: string[]): Observed[] {
  if (vaishnava && smarta.join() === vaishnava.join()) return [{ by: 'all', on: smarta }]
  return [{ by: 'smarta', on: smarta }, ...(vaishnava ? [{ by: 'vaishnava' as const, on: vaishnava }] : [])]
}
