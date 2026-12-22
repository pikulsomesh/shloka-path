/** Festival days that others have published, read on 2026-12-22. They check our own calculation and are not used by the app. */
import type { FestivalId } from '../../../app/festivals/festivals'

type Days = [FestivalId, string][]

/** ISKCON Houston's calendars for 2025, 2026 and 2027, on iskconhouston.org. Gita Jayanti is "Advent of Srimad Bhagavad-gita". */
export const houstonVaishnava: Days = [
  ['rama-navami', '2025-04-06'], ['narasimha-jayanti', '2025-05-11'], ['janmashtami', '2025-08-16'],
  ['vamana-jayanti', '2025-09-04'], ['gita-jayanti', '2025-12-01'],
  ['rama-navami', '2026-03-26'], ['narasimha-jayanti', '2026-04-30'], ['janmashtami', '2026-09-04'],
  ['vamana-jayanti', '2026-09-23'], ['gita-jayanti', '2026-12-20'],
  ['bhishma-ekadashi', '2027-02-17'], ['rama-navami', '2027-04-14'], ['narasimha-jayanti', '2027-05-18'],
  ['janmashtami', '2027-08-25'], ['vamana-jayanti', '2027-09-12'], ['gita-jayanti', '2027-12-09'],
]

/** https://haindavam.org/festivals/festival_calendar/dallas, for 2026. */
export const dallasSmarta: Days = [
  ['bhishma-ashtami', '2026-01-25'], ['rama-navami', '2026-03-26'], ['narasimha-jayanti', '2026-04-29'],
  ['janmashtami', '2026-09-03'], ['vamana-jayanti', '2026-09-22'], ['gita-jayanti', '2026-12-19'],
  // https://www.mypanchang.com/ramanavami.php?locid=4684888
  ['rama-navami', '2027-04-14'], ['rama-navami', '2028-04-03'],
]

/** https://en.wikipedia.org/wiki/Vaikuntha_Ekadashi, which also says that 2027 has none. */
export const vaikuntha = ['2026-12-20', '2028-01-08']

const inCity = (latitude: number, longitude: number, timeZone: string, ...[bhishma, rama, narasimha, krishna, vamana, gita]: string[]) => ({
  place: { latitude, longitude, timeZone },
  days: [
    ['bhishma-ashtami', bhishma], ['rama-navami', rama], ['narasimha-jayanti', narasimha],
    ['janmashtami', krishna], ['vamana-jayanti', vamana], ['gita-jayanti', gita],
  ] as Days,
})

/** The same site for other cities: haindavam.org/festivals/festival_calendar/london, /mumbai and /melbourne. */
export const cities2026 = [
  inCity(51.5074, -0.1278, 'Europe/London', '2026-01-26', '2026-03-26', '2026-04-29', '2026-09-03', '2026-09-23', '2026-12-20'),
  inCity(19.0728, 72.8826, 'Asia/Kolkata', '2026-01-26', '2026-03-26', '2026-04-30', '2026-09-04', '2026-09-23', '2026-12-20'),
  inCity(-37.814, 144.9633, 'Australia/Melbourne', '2026-01-26', '2026-03-27', '2026-04-30', '2026-09-04', '2026-09-23', '2026-12-20'),
]
