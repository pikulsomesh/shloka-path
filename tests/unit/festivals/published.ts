/** Festival days that others have published, read on 2026-12-22. They check our own calculation and are not used by the app. */
import { DALLAS, type Place } from '../../../app/almanac/calculate'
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

const DELHI = { latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' }
const UJJAIN = { latitude: 23.1793, longitude: 75.7849, timeZone: 'Asia/Kolkata' }
const LANCASTER = { latitude: 34.6981, longitude: -118.1366, timeZone: 'America/Los_Angeles' }
const NEW_YORK = { latitude: 40.7128, longitude: -74.006, timeZone: 'America/New_York' }
const [LONDON, MUMBAI, MELBOURNE] = cities2026.map(({ place }) => place) as [Place, Place, Place]

/** Days that go by the moon's star in a month of the sun. */
export const byStar: { source: string; place: Place; days: Days }[] = [
  {
    source: 'https://www.prokerala.com/festivals/aadi-pooram.html',
    place: UJJAIN,
    // The star comes twice in Adi of 2026, on July 18 and August 14.
    days: ['2020-07-24', '2021-08-11', '2022-08-01', '2023-07-22', '2024-08-07', '2025-07-28', '2026-08-14', '2027-08-05', '2028-07-25', '2029-08-12']
      .map((day) => ['andal-jayanti', day]),
  },
  {
    source: 'https://www.drikpanchang.com/hindu-saints/ramanuja/ramanuja-jayanti.html, and for 2024 latestly.com quoting it',
    place: DELHI,
    // The star comes twice in Chithirai of 2024, on April 14 and May 12.
    days: ['2020-04-28', '2021-04-18', '2024-05-12', '2025-05-02', '2027-05-10', '2029-04-20'].map((day) => ['ramanuja-jayanti', day]),
  },
  {
    source: 'https://www.drikpanchang.com/hindu-saints/ramanuja/ramanuja-jayanti.html?year=2022',
    place: { latitude: 41.1408, longitude: -73.2613, timeZone: 'America/New_York' },
    days: [['ramanuja-jayanti', '2022-05-05']],
  },
  {
    source: 'https://www.drikpanchang.com/tamil/tamil-calendar.html, and its pages on Ramanuja Jayanti and Vaikasi Visakam',
    place: LANCASTER,
    // Visakha comes twice in Vaikasi of 2022 and of 2030.
    days: [
      ['nammalvar', '2021-05-25'], ['ramanuja-jayanti', '2022-05-05'], ['nammalvar', '2022-06-12'], ['andal-jayanti', '2022-07-31'],
      ['ramanuja-jayanti', '2026-04-22'], ['nammalvar', '2026-05-29'], ['andal-jayanti', '2026-08-14'],
      ['nammalvar', '2029-05-26'], ['ramanuja-jayanti', '2030-05-07'], ['nammalvar', '2030-06-13'],
    ],
  },
  {
    // The star begins after sunrise on this day and is over before the next.
    source: 'https://www.dnaindia.com/lifestyle/report-vaikasi-visakam-2021-date-time-significance-and-why-it-is-celebrated-by-tamilians-across-the-world-2891782',
    place: DELHI,
    days: [['nammalvar', '2021-05-25'], ['nammalvar', '2027-05-20']],
  },
  {
    source: 'https://hindutone.com/festivals/ramanuja-jayanti-2027/ and /vaikasi-visakam-2027/',
    place: NEW_YORK,
    days: [['ramanuja-jayanti', '2027-05-10'], ['nammalvar', '2027-05-19']],
  },
  ...([[29.7604, -95.3698, 'America/Chicago', '2027-05-19'], [30.6954, -88.0399, 'America/Chicago', '2026-05-29'], [32.7157, -117.1611, 'America/Los_Angeles', '2026-05-29']] as const).map(
    ([latitude, longitude, timeZone, day]) => ({
      source: 'https://minimela.org/wp-content/uploads/panchangam/, for Houston, Mobile and San Diego, made by gurudeva.org',
      place: { latitude, longitude, timeZone },
      days: [['nammalvar', day]] as Days,
    }),
  ),
  ...([[DALLAS, '05-29', '08-14'], [LONDON, '05-30', '08-14'], [MUMBAI, '05-30', '08-14'], [MELBOURNE, '05-30', '08-15']] as const).map(
    ([place, visakha, puram]) => ({
      source: 'https://haindavam.org/festivals/festival_calendar/dallas, /london, /mumbai and /melbourne',
      place,
      days: [['ramanuja-jayanti', '2026-04-22'], ['nammalvar', `2026-${visakha}`], ['andal-jayanti', `2026-${puram}`]] as Days,
    }),
  ),
]
