/** Minutes that a time zone is ahead of UTC at an instant. */
export function minutesAhead(timeZone: string, at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(at)
  const part = (type: string) => Number(parts.find((one) => one.type === type)!.value)
  return Math.round((Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute')) - Math.floor(at / 60_000) * 60_000) / 60_000)
}

/** Local date and time at an instant, as YYYY-MM-DDTHH:MM. */
export const localTimeAt = (at: number, timeZone: string): string =>
  new Date(at + minutesAhead(timeZone, at) * 60_000).toISOString().slice(0, 16)

/** The instant of a local date and time, written YYYY-MM-DDTHH:MM. */
export function instantAt(local: string, timeZone: string): number {
  const asUtc = Date.parse(`${local}Z`)
  const guess = asUtc - minutesAhead(timeZone, asUtc) * 60_000
  return asUtc - minutesAhead(timeZone, guess) * 60_000
}

/** True when this device's clock shows another time than a place does. It uses only the device's own time zone setting. */
export const isElsewhere = (timeZone: string, now = new Date()): boolean =>
  minutesAhead(timeZone, now.getTime()) !== -now.getTimezoneOffset()
