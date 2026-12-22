import { odiaToDevanagari, odiaToRoman, tidyOdia } from '../lib/odia'

/** The letters an Odia book is shown in. It opens in its own, whatever script is chosen for Sanskrit. */
export const odiaLetters = {
  odia: { name: 'Odia · ଓଡ଼ିଆ', lang: 'or', show: tidyOdia },
  roman: { name: 'Roman', lang: 'or-Latn', show: odiaToRoman },
  devanagari: { name: 'Devanagari · देवनागरी', lang: 'or-Deva', show: odiaToDevanagari },
} as const

export type OdiaLetters = keyof typeof odiaLetters

const KEY = 'shloka-path-odia-letters'

function load(): OdiaLetters {
  try {
    const saved = localStorage.getItem(KEY)
    return saved && Object.hasOwn(odiaLetters, saved) ? (saved as OdiaLetters) : 'odia'
  } catch {
    return 'odia'
  }
}

let chosen = $state(load())

export const odia = {
  get letters() {
    return chosen
  },
  set letters(value: OdiaLetters) {
    chosen = value
    try {
      localStorage.setItem(KEY, value)
    } catch {
      // Storage is blocked, so the choice lasts until the app closes.
    }
  },
}
