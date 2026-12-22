import { expect, test } from 'vitest'
import file from '../../../content/places/cities.json'
import { citiesOnThisClock, findCities, plain, readCities } from '../../../app/almanac/cities'
import { dallas, readCity } from '../../../app/almanac/place.svelte'

const cities = readCities(file)
const first = (typed: string) => {
  const [city] = findCities(typed, cities)
  return city && `${city.name}, ${city.region}`
}

test('cities are found by the names people use', () => {
  expect(first('dallas')).toBe('Dallas, TX, United States')
  expect(first('mumb')).toBe('Mumbai, Maharashtra, India')
  expect(first('Bombay')).toBe('Mumbai, Maharashtra, India')
  expect(first('kashi')).toBe('Varanasi, Uttar Pradesh, India')
  expect(first('ayodhya')).toContain('Uttar Pradesh')
  expect(first('sao paulo')).toBe('São Paulo, Brazil')
  expect(first('bhubaneswar')).toBe('Bhubaneshwar, Odisha, India')
  expect(first('birmingham al')).toBe('Birmingham, AL, United States')
  for (const town of ['Tirupati', 'Puri', 'Dwarka', 'Udupi', 'Vrindavan', 'Rameswaram', 'Plano', 'Frisco', 'Irving']) expect(first(town), town).toMatch(town)
  expect(findCities('  ', cities)).toEqual([])
  expect(findCities('zzzz', cities)).toEqual([])
})

test('every city is complete and usable', () => {
  expect(cities.length).toBeGreaterThan(8000)
  for (const { name, region, latitude, longitude, timeZone, words } of cities) {
    expect(name && region && words, name).toBeTruthy()
    expect(Math.abs(latitude), name).toBeLessThanOrEqual(65.5)
    expect(Math.abs(longitude), name).toBeLessThanOrEqual(180)
    expect(timeZone, name).toMatch(/\w/)
  }
  for (const zone of file.zones) expect(() => new Intl.DateTimeFormat('en-US', { timeZone: zone }), zone).not.toThrow()
  const labels = cities.map(({ name, region }) => `${name}, ${region}`)
  expect(new Set(labels).size).toBe(labels.length)
})

test('suggestions show the same time as the device', () => {
  const suggested = citiesOnThisClock(cities)
  expect(suggested.length).toBeGreaterThan(0)
})

test('marks are ignored in a search', () => expect(plain('  São-Paulo, Łódź ')).toBe('sao paulo lodz'))

test('a damaged saved city falls back to Dallas', () => {
  const pune = { name: 'Pune', latitude: 18.52, longitude: 73.86, timeZone: 'Asia/Kolkata' }
  expect(readCity(JSON.stringify(pune))).toEqual(pune)
  for (const saved of [null, '', '{}', 'null', JSON.stringify({ ...pune, latitude: 'x' }), JSON.stringify({ ...pune, timeZone: 'Mars/Base' })]) {
    expect(readCity(saved)).toBe(dallas)
  }
})
