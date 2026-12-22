/** Where dates and sunrise times are worked out for. */
export interface City {
  name: string
  latitude: number
  longitude: number
  timeZone: string
}

const KEY = 'shloka-path-city'
export const dallas: City = { name: 'Dallas', latitude: 32.7767, longitude: -96.797, timeZone: 'America/Chicago' }

/** The saved city, or Dallas if there is none that this device can use. */
export function readCity(saved: string | null): City {
  try {
    const { name, latitude, longitude, timeZone } = JSON.parse(saved ?? '') as City
    if (!name || typeof name !== 'string' || !(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180) || typeof timeZone !== 'string') return dallas
    new Intl.DateTimeFormat('en-US', { timeZone }) // Throws if the device does not know the time zone.
    return { name, latitude, longitude, timeZone }
  } catch {
    return dallas
  }
}

function load(): City {
  try {
    return readCity(localStorage.getItem(KEY))
  } catch {
    return dallas // Storage is blocked.
  }
}

let place = $state.raw(load())

// Another tab chose a city, or everything was deleted.
globalThis.addEventListener?.('storage', ({ key }) => {
  if (key === KEY || key === null) place = load()
})

/** The reader's city. It is chosen from a list, kept on this device and never sent anywhere. */
export const chosen = {
  get place(): City {
    return place
  },
}

export const isDallas = (city: City): boolean => city.name === dallas.name && city.timeZone === dallas.timeZone

export function choosePlace(city: City): void {
  place = isDallas(city) ? dallas : city
  try {
    if (isDallas(city)) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(city))
  } catch {
    // Storage is blocked, so the choice lasts until the app closes.
  }
}
