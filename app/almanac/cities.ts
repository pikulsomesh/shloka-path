import { minutesAhead } from './clock'
import type { City } from './place.svelte'

export interface ListedCity extends City {
  /** "Maharashtra, India". Tells apart cities of the same name. */
  region: string
  /** Its names in small plain letters, for searching. */
  words: string
}

/** Small letters without marks, so that "sao" finds "São Paulo". */
export const plain = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[øöő]/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/æ/g, 'ae')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Reads the file made by tools/almanac/cities.ts. The largest city comes first. */
export function readCities({ zones, cities }: { zones: string[]; cities: string[] }): ListedCity[] {
  const countries = new Intl.DisplayNames(['en'], { type: 'region' })
  return cities.map((line) => {
    const [name = '', area = '', country = '', latitude, longitude, zone, also = ''] = line.split('|')
    const region = [area, countries.of(country)].filter(Boolean).join(', ')
    return {
      name, region, latitude: Number(latitude), longitude: Number(longitude), timeZone: zones[Number(zone)]!,
      words: plain(`${name} ${also} ${region}`),
    }
  })
}

let loaded: Promise<ListedCity[]> | undefined
/** The whole list is searched on the device. It is loaded when the search opens. */
export const loadCities = (): Promise<ListedCity[]> =>
  (loaded ??= import('../../content/places/cities.json').then((file) => readCities(file.default)).catch((error) => {
    loaded = undefined
    throw error
  }))

/**
 * Cities where every typed word begins a word of the name, state or country. A name typed in full comes first, then other
 * whole words, then names that begin that way.
 */
export function findCities(typed: string, cities: ListedCity[], most = 8): ListedCity[] {
  const query = plain(typed)
  if (!query) return []
  const wanted = query.split(' ')
  const rank = ({ name, words }: ListedCity) =>
    plain(name) === query ? 0 : ` ${words} `.includes(` ${query} `) ? 1 : words.startsWith(query) ? 2 : 3
  return cities
    .filter(({ words }) => wanted.every((word) => ` ${words}`.includes(` ${word}`)))
    .map((city) => ({ city, rank: rank(city) }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, most)
    .map(({ city }) => city)
}

/** Large cities whose clocks show the same time as this device: a first guess that needs no location. */
export function citiesOnThisClock(cities: ListedCity[], now = new Date(), most = 6): ListedCity[] {
  const zones = new Map<string, boolean>()
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone
  const same = (zone: string) => {
    if (!zones.has(zone)) zones.set(zone, zone === own || minutesAhead(zone, now.getTime()) === -now.getTimezoneOffset())
    return zones.get(zone)!
  }
  const alike = cities.filter(({ timeZone }) => same(timeZone))
  const exact = alike.filter(({ timeZone }) => timeZone === own)
  return (exact.length > 0 ? exact : alike).slice(0, most)
}
