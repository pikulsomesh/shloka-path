// The moon's place among the 27 stars. Like calculate.ts it is large, so the app loads it with import().
import * as Astronomy from 'astronomy-engine'
import { ayanamsa } from './calculate.ts'

const DAY = 86_400_000
/** The circle has 27 stars of four quarters each. */
export const QUARTERS = 108
const WIDTH = 360 / QUARTERS
const DEGREES_A_DAY = 13.176

const turn = (degrees: number) => ((degrees % 360) + 360) % 360
const radians = (degrees: number) => (degrees * Math.PI) / 180

/** The small sway of the earth's axis, in degrees. Stars and moon share it, so it is taken out. Good to 0.5 arcseconds. */
function sway(time: number): number {
  const days = (time - Date.UTC(2000, 0, 1, 12)) / DAY
  const node = radians(125.04452 - 0.0529537648 * days)
  const sun = radians(280.4665 + 0.98564736 * days)
  const moon = radians(218.3165 + 13.17639648 * days)
  return (-17.2 * Math.sin(node) - 1.32 * Math.sin(2 * sun) - 0.23 * Math.sin(2 * moon) + 0.21 * Math.sin(2 * node)) / 3600
}

/** Degrees from the start of Aśvinī, by the Lahiri ayanamsa, as seen from the centre of the earth. */
export const moonAt = (time: number): number => turn(Astronomy.EclipticGeoMoon(new Date(time)).lon - sway(time) - ayanamsa(time))

/**
 * Which quarter the moon is in, from 0 (Aśvinī, first quarter) to 107 (Revatī, fourth quarter).
 * @param shift degrees to add, for a calendar that starts the circle elsewhere
 */
export const quarterAt = (time: number, shift = 0): number => Math.floor(turn(moonAt(time) + shift) / WIDTH) % QUARTERS

/** The instant near `near` when the moon enters a quarter. */
function whenEntering(quarter: number, near: number): number {
  let time = near
  for (let i = 0; i < 12; i++) {
    const left = turn(quarter * WIDTH - moonAt(time) + 180) - 180
    time += (left / DEGREES_A_DAY) * DAY
    if (Math.abs(left) < 1e-6) break
  }
  return time
}

export interface Stay {
  /** 0 to 107 */
  quarter: number
  from: number
  to: number
}

/** The whole time that the moon spends in the quarter it is in at an instant. */
export function stayAt(time: number): Stay {
  const quarter = quarterAt(time)
  return { quarter, from: whenEntering(quarter, time), to: whenEntering((quarter + 1) % QUARTERS, time) }
}

/** Every quarter the moon is in between two instants, in order. */
export function staysBetween(from: number, to: number): Stay[] {
  const stays = [stayAt(from)]
  while (stays.at(-1)!.to < to) {
    const { quarter, to: begins } = stays.at(-1)!
    const next = (quarter + 1) % QUARTERS
    stays.push({ quarter: next, from: begins, to: whenEntering((next + 1) % QUARTERS, begins + DAY / 4) })
  }
  return stays
}

/** The instant when the moon enters a star (0 to 26), near another instant. */
export const whenStarBegins = (star: number, near: number): number => whenEntering(star * 4, near)
