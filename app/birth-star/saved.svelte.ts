const KEY = 'shloka-path-birth-star'

function load(): number | null {
  try {
    const saved = localStorage.getItem(KEY)
    return saved !== null && /^\d{1,3}$/.test(saved) && Number(saved) < 108 ? Number(saved) : null
  } catch {
    return null // Storage is blocked.
  }
}

let quarter = $state(load())

/** The quarter the reader asked to keep, from 0 to 107. Never the date, time or place of birth, and never synced. */
export const kept = {
  get quarter(): number | null {
    return quarter
  },
  set quarter(value: number | null) {
    quarter = value
    try {
      if (value === null) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, String(value))
    } catch {
      // Storage is blocked, so it lasts until the app closes.
    }
  },
  /** "Delete my data" clears the storage, so the page looks again each time it opens. */
  refresh() {
    quarter = load()
  },
}
