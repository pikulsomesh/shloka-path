import { language, t } from './labels'

/** For a language that the browser cannot write dates in. Chrome cannot write them in Odia. */
const NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
  'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat',
]
const name = (english: string | undefined): string | undefined => (english && NAMES.includes(english) ? t(english) : english)

/**
 * A date or a time in the language of the menus: "Saturday, January 2", "शनिवार, 2 जनवरी".
 * `english` is how English writes it. An empty list follows the device.
 */
export function writeTime(at: Date | number, options: Intl.DateTimeFormatOptions, english: string[] = ['en-US']): string {
  const now = language()
  if (now === 'en') return new Intl.DateTimeFormat(english, options).format(at)
  const locale = `${now}-IN`
  if (Intl.DateTimeFormat.supportedLocalesOf(locale).length > 0) return new Intl.DateTimeFormat(locale, options).format(at)

  const written = new Intl.DateTimeFormat('en-US', { ...options, ...(options.month && { month: 'long' }) }).formatToParts(at)
  const part = (type: Intl.DateTimeFormatPartTypes) => written.find((one) => one.type === type)?.value
  const day = [part('day'), name(part('month')), part('year')].filter(Boolean).join(' ')
  const clock = options.hour && `${part('hour')}:${part('minute')} ${part('dayPeriod')}`
  return [name(part('weekday')), day, clock].filter(Boolean).join(', ')
}
