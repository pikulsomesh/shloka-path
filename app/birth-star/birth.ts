// Works out a birth star from a date, a time and a place. The rules and checks are in docs/birth-star.md.
import { instantAt, minutesAhead } from '../almanac/clock.ts'
import { quarterAt, stayAt, staysBetween, whenStarBegins, type Stay } from '../almanac/moon.ts'

const MINUTE = 60_000
const DAY = 86_400_000

/** The first date the page accepts. */
export const FIRST_DATE = '1910-01-01'

/** Other starting points of the circle, as degrees to add to a Lahiri place. Taken from the Swiss Ephemeris. */
export const OTHER_STARTS = [
  { name: 'Krishnamurti (KP)', shift: 0.09685 },
  { name: 'Raman', shift: 1.4463 },
]

/** The instants when a place's clocks showed a local time. None if they were moved past it, two if they were put back over it. */
export function instantsAt(local: string, timeZone: string): number[] {
  const asUtc = Date.parse(`${local}Z`)
  const offsets = new Set([-DAY, 0, DAY].map((shift) => minutesAhead(timeZone, asUtc + shift)))
  return [...offsets]
    .map((ahead) => ({ ahead, at: asUtc - ahead * MINUTE }))
    .filter(({ ahead, at }) => minutesAhead(timeZone, at) === ahead)
    .map(({ at }) => at)
    .sort((a, b) => a - b)
}

export interface Reading extends Stay {
  at: number
  /** Minutes that the clocks there were ahead of UTC. */
  ahead: number
  /** When the moon entered this star, and when it left. */
  star: { from: number; to: number }
  /** What other starting points of the circle would give, where that differs. */
  others: { name: string; quarter: number }[]
  /** What the answer would be if the clock was kept differently there. */
  clocks: { why: ClockDoubt; quarter: number }[]
}

export type ClockDoubt = 'kolkata' | 'mumbai' | 'hour-less' | 'hour-more'

/** Ways that the recorded time zone may not be the clock that was read, as minutes to add to the instant. */
function clockDoubts(at: number, timeZone: string): { why: ClockDoubt; minutes: number }[] {
  const year = new Date(at).getUTCFullYear()
  const fromIndia = 330 // Indian Standard Time is 5 hours 30 minutes ahead of UTC.
  if (timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta') {
    const ahead = minutesAhead(timeZone, at)
    return [
      ...(year < 1949 ? [{ why: 'kolkata' as const, minutes: ahead - (fromIndia + 23) }] : []),
      ...(year < 1956 ? [{ why: 'mumbai' as const, minutes: ahead - (fromIndia - 39) }] : []),
    ]
  }
  return year < 1970 ? [{ why: 'hour-less', minutes: 60 }, { why: 'hour-more', minutes: -60 }] : []
}

function read(at: number, timeZone: string): Reading {
  const stay = stayAt(at)
  const star = Math.floor(stay.quarter / 4)
  return {
    ...stay,
    at,
    ahead: minutesAhead(timeZone, at),
    star: { from: whenStarBegins(star, stay.from), to: whenStarBegins((star + 1) % 27, stay.to) },
    others: OTHER_STARTS.map(({ name, shift }) => ({ name, quarter: quarterAt(at, shift) })).filter(({ quarter }) => quarter !== stay.quarter),
    clocks: clockDoubts(at, timeZone)
      .map(({ why, minutes }) => ({ why, quarter: quarterAt(at + minutes * MINUTE) }))
      .filter(({ quarter }) => quarter !== stay.quarter),
  }
}

export type Answer =
  | { kind: 'known'; reading: Reading }
  /** The clocks were put back and showed this time twice, and the moon was in another quarter the second time. */
  | { kind: 'twice'; readings: [Reading, Reading] }
  /** The clocks were moved forward past this time. */
  | { kind: 'skipped' }
  /** No time of birth: everything the moon passed through on that date. */
  | { kind: 'day'; stays: Stay[] }

/** @param date YYYY-MM-DD  @param time HH:MM, or nothing if it is not known */
export function birthStar(date: string, time: string | undefined, timeZone: string): Answer {
  if (!time) {
    const next = new Date(Date.parse(date) + DAY).toISOString().slice(0, 10)
    return { kind: 'day', stays: staysBetween(instantAt(`${date}T00:00`, timeZone), instantAt(`${next}T00:00`, timeZone)) }
  }
  const [first, second] = instantsAt(`${date}T${time}`, timeZone).map((at) => read(at, timeZone))
  if (!first) return { kind: 'skipped' }
  if (second && second.quarter !== first.quarter) return { kind: 'twice', readings: [first, second] }
  return { kind: 'known', reading: first }
}
