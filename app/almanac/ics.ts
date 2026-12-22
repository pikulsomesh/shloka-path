/** Something to put in a calendar. Times are instants. Without them it lasts all day. */
export interface CalendarEvent {
  /** Stays the same whenever the event is made again, so that a calendar can update it instead of adding it twice. */
  id: string
  /** YYYY-MM-DD */
  date: string
  title: string
  description?: string
  from?: number
  to?: number
}

const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]|\.\d+/g, '')
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')

/** Lines may hold 75 bytes. A longer one goes on after a line break and a space. */
function fold(line: string): string {
  let folded = ''
  let bytes = 0
  for (const letter of line) {
    const size = new TextEncoder().encode(letter).length
    if (bytes + size > 75) {
      folded += '\r\n '
      bytes = 1
    }
    folded += letter
    bytes += size
  }
  return folded
}

function writeEvent({ id, date, title, description, from, to }: CalendarEvent, madeAt: number): string[] {
  const nextDay = new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10)
  const timed = from !== undefined && to !== undefined
  return [
    'BEGIN:VEVENT',
    `UID:${id}@shloka-path`,
    `DTSTAMP:${stamp(madeAt)}`,
    `SEQUENCE:${Math.floor(madeAt / 60_000)}`,
    ...(timed
      ? [`DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`]
      : [`DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${nextDay.replaceAll('-', '')}`]),
    `SUMMARY:${escape(title)}`,
    ...(description ? [`DESCRIPTION:${escape(description)}`] : []),
    // Does not mark the reader as busy.
    'TRANSP:TRANSPARENT',
    ...(timed ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(title)}`, 'TRIGGER:PT0M', 'END:VALARM'] : []),
    'END:VEVENT',
  ]
}

/** The text of an .ics file, which Google, Apple and other calendars can read (RFC 5545). */
export const calendarFile = (events: CalendarEvent[], name: string, madeAt = Date.now()): string =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shloka Path//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escape(name)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:P7D',
    ...events.flatMap((event) => writeEvent(event, madeAt)),
    'END:VCALENDAR',
  ].map((line) => `${fold(line)}\r\n`).join('')

/** Hands the file to the device, which offers to open it in a calendar. */
export function saveCalendar(text: string, name: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
