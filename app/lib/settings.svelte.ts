import { languageOfScript, languages, type Language } from '../meanings/languages'
import { withLongMarks } from './sanskrit'
import { scripts, toScript, type Script } from './scripts'
import { hasTones, romanTones, withoutTones } from './tones'

export const choices = {
  view: ['printed', 'easy', 'meaning'],
  script: Object.keys(scripts) as Script[],
  meanings: Object.keys(languages) as Language[],
  /** Whether menus and buttons are in that language too, where they have been translated. */
  menus: ['on', 'off'],
  /** Whether the language came with the script, and follows it, or was chosen by the reader, and stays. */
  languageFrom: ['script', 'reader'],
  /** The same for the script: whether it came with the language, or was chosen by the reader. */
  scriptFrom: ['language', 'reader'],
  /** How much is said about a meaning. */
  depth: ['short', 'full', 'simple'],
  second: ['none', ...(Object.keys(scripts) as Script[])],
  longMarks: ['plain', 'marked'],
  marks: ['on', 'off'],
  /** How a text is read: one verse on each page, as many as the screen holds, or all of it on one long page. */
  pages: ['one', 'fit', 'scroll'],
  /** Whether the meaning stands below each verse on those pages. */
  withMeaning: ['on', 'off'],
  /** The tone marks of Vedic texts. */
  tones: ['on', 'off'],
  size: ['small', 'medium', 'large', 'huge'],
  theme: ['auto', 'light', 'dark'],
  /** Pro mode: how each sound was made. */
  details: ['off', 'on'],
} as const

export type Settings = { -readonly [K in keyof typeof choices]: (typeof choices)[K][number] }

const KEY = 'shloka-path-settings'
const defaults: Settings = { view: 'easy', script: 'roman', second: 'none', meanings: 'en', menus: 'on', languageFrom: 'script', scriptFrom: 'language', depth: 'full', longMarks: 'plain', marks: 'on', tones: 'on', pages: 'one', withMeaning: 'on', size: 'medium', theme: 'auto', details: 'off' }

/** Keeps the saved values that this version still understands. */
export function readSettings(saved: string | null): Settings {
  const result: Record<string, string> = { ...defaults }
  try {
    const values: unknown = JSON.parse(saved ?? '{}')
    for (const [key, allowed] of Object.entries(choices)) {
      const value = (values as Record<string, unknown> | null)?.[key]
      if ((allowed as readonly unknown[]).includes(value)) result[key] = value as string
    }
    // Whoever chose a language when it was only for the meanings keeps English menus until they say otherwise.
    const old = values as Partial<Settings> | null
    if (old?.meanings && old.meanings !== 'en' && !old.menus) result.menus = 'off'
    // Before the language followed the script, any other language had been chosen by hand.
    if (old && !old.languageFrom) {
      if (result.meanings !== 'en') result.languageFrom = 'reader'
      else followScript(result as Settings)
    }
    // Before the script followed the language, any other script had been chosen by hand.
    if (old && !old.scriptFrom && (result.script !== 'roman' || result.meanings !== 'en')) result.scriptFrom = 'reader'
  } catch {
    // Damaged settings fall back to the defaults.
  }
  return result as Settings
}

/** Puts the meanings in the language of the script. The menus stay in English, because the reader asked only for other letters. */
function followScript(to: Settings): void {
  const language = languageOfScript(to.script)
  to.meanings = language ?? 'en'
  to.menus = language ? 'off' : 'on'
}

/**
 * Changes the script. The meanings come along, unless the reader has chosen their language. From then on the script stays
 * when the language changes, until it is again the one that goes with the language.
 */
export function chooseScript(script: Script): void {
  const expected = languages[settings.meanings].script === script
  settings.script = script
  if (settings.languageFrom === 'script') followScript(settings)
  settings.scriptFrom = expected || (script === 'roman' && settings.meanings === 'en') ? 'language' : 'reader'
}

/**
 * Changes the language of the meanings, and of the menus where they are translated. The verses come in its script, unless
 * the reader has chosen other letters. From then on the language stays when the script
 * changes. English beside Roman or Devanagari letters is how the app starts, so that says nothing about other scripts.
 */
export function chooseLanguage(language: Language): void {
  settings.meanings = language
  settings.menus = 'on'
  if (settings.scriptFrom === 'language') settings.script = languages[language].script
  settings.languageFrom = language === 'en' && !languageOfScript(settings.script) ? 'script' : 'reader'
}

/** Sets both as given, as in a link that carries them. Neither brings the other along. */
export function openWith({ language, script }: { language: Language; script: Script }): void {
  Object.assign(settings, { meanings: language, menus: 'on', languageFrom: 'reader', script, scriptFrom: 'reader' })
}

/** The choices this device had saved when the page opened. One that came with an update is not among them. */
export let remembered: ReadonlySet<string> = new Set()

function load(): Settings {
  try {
    const saved = localStorage.getItem(KEY)
    remembered = new Set(Object.keys((JSON.parse(saved ?? '{}') as object | null) ?? {}))
    return readSettings(saved)
  } catch {
    return { ...defaults } // Storage is blocked, or what it holds is damaged.
  }
}

export const settings = $state(load())

export function saveSettings(): void {
  const text = JSON.stringify(settings)
  try {
    localStorage.setItem(KEY, text)
  } catch {
    // Storage is blocked, so the choice lasts until the app closes.
  }
}

/** Sanskrit in the learner's chosen script and spelling. `before` is what comes just before in the same word. */
export const show = (roman: string, before = ''): string => showIn(settings.script, roman, before)

export function showIn(script: Script, roman: string, before = ''): string {
  const text = settings.tones === 'off' && hasTones(roman) ? withoutTones(roman) : roman
  if (script !== 'roman') return toScript(text, script, before)
  return romanTones(settings.longMarks === 'marked' ? withLongMarks(text) : text)
}
