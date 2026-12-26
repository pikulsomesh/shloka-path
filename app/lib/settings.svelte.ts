import { languageOfScript, languages, type Language } from '../meanings/languages'
import type { Preset } from './preset'
import { withLongMarks } from './sanskrit'
import { scripts, toScript, type Script } from './scripts'
import { hasTones, romanTones, withoutTones } from './tones'

export const choices = {
  /** How a verse is written. "both" is as printed, with the easy pieces below it. */
  view: ['printed', 'easy', 'both', 'meaning'],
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
function followScript(to: Pick<Settings, 'script' | 'meanings' | 'menus'>): void {
  const language = languageOfScript(to.script)
  to.meanings = language ?? 'en'
  to.menus = language ? 'off' : 'on'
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

/** The choices that a link can bring. */
export const linkable = ['script', 'meanings', 'menus', 'languageFrom', 'scriptFrom'] as const
type Linkable = Pick<Settings, (typeof linkable)[number]>

const LINK = 'shloka-path-link'
const FIRST = 'shloka-path-from-link'

/**
 * A link can open the app in another language and script, for somebody the sender has in mind. It never replaces what a
 * reader has chosen, here or on their other devices.
 *
 * `own` holds the reader's choices while those of a link are shown. They are what is saved, until the reader keeps the link's.
 * `unsent` is for a new reader, who has chosen nothing: the link's choices are saved on this device, and stay out of the
 * progress that syncs until the reader makes a choice.
 */
export const link = $state<{ own?: Linkable; unsent: boolean }>({ unsent: false })

const pick = ({ script, meanings, menus, languageFrom, scriptFrom }: Settings): Linkable => ({ script, meanings, menus, languageFrom, scriptFrom })
const looksLike = (a: Linkable, b: Linkable) => a.script === b.script && a.meanings === b.meanings

/** Finds what a link had brought before the page was loaded again. That is kept as long as the tab is open. */
function resumeLink(): void {
  try {
    link.unsent = localStorage.getItem(FIRST) !== null
    const shown = sessionStorage.getItem(LINK)
    if (!shown) return
    link.own = pick(settings)
    Object.assign(settings, pick(readSettings(shown)))
  } catch {
    // Storage is blocked, so there is nothing to look for.
  }
}
resumeLink()

/** Shows the app as a link asks. Somebody new here keeps it so. Anybody else is asked, by FromLink.svelte. */
export function followLink({ language, script }: Preset, isNew = false): void {
  if (!language && !script) return
  const own = link.own ?? pick(settings)
  const shown = { ...own }
  if (script) shown.script = script
  if (language) {
    if (language !== own.meanings) shown.menus = 'on'
    shown.meanings = language
    shown.languageFrom = cameFrom(language, shown.script)
  }
  shown.scriptFrom = languages[shown.meanings].script === shown.script ? 'language' : 'reader'
  link.unsent ||= isNew
  link.own = isNew || looksLike(own, shown) ? undefined : own
  Object.assign(settings, link.own || isNew ? shown : own)
}

/** The reader keeps what the link brought. */
export function keepLink(): void {
  link.own = undefined
  link.unsent = false
}

/** The reader goes back to their own choices. */
export function leaveLink(): void {
  Object.assign(settings, link.own)
  link.own = undefined
}

/** What the reader has chosen, whatever a link shows at the moment. This is what is saved. */
export const ownSettings = (): Settings => ({ ...settings, ...link.own })

/** For a link: English beside Roman or Devanagari letters is how the app starts, so that says nothing about other scripts. */
const cameFrom = (language: Language, script: Script) => (language === 'en' && !languageOfScript(script) ? 'script' : 'reader')

/** Makes a choice of the reader's own. While a link's choices are shown, only the one just made changes among them. */
function choose(change: (to: Linkable) => void, shown: Partial<Linkable>): void {
  link.unsent = false
  if (!link.own) return change(settings)
  change(link.own)
  Object.assign(settings, shown)
  if (looksLike(link.own, settings)) leaveLink() // They have come to the same.
}

/**
 * Changes the script. The meanings come along, unless the reader has chosen their language. From then on the script stays
 * when the language changes, until it is again the one that goes with the language.
 */
export function chooseScript(script: Script): void {
  choose((to) => {
    const expected = languages[to.meanings].script === script
    to.script = script
    if (to.languageFrom === 'script') followScript(to)
    to.scriptFrom = expected || (script === 'roman' && to.meanings === 'en') ? 'language' : 'reader'
  }, { script })
}

/**
 * Changes the language of the meanings, and of the menus where they are translated. The verses come in its script, unless
 * the reader has chosen other letters. From then on the language stays when the script changes, English too.
 */
export function chooseLanguage(language: Language): void {
  const { script } = languages[language]
  choose((to) => {
    to.meanings = language
    to.menus = 'on'
    if (to.scriptFrom === 'language') to.script = script
    to.languageFrom = 'reader'
  }, { meanings: language, menus: 'on', ...(settings.scriptFrom === 'language' && { script }) })
}

/** Whether menus and buttons are in the chosen language too. */
export function chooseMenus(menus: Settings['menus']): void {
  choose((to) => (to.menus = menus), { menus })
}

function keep(storage: () => Storage, key: string, value: string | undefined): void {
  try {
    if (value === undefined) storage().removeItem(key)
    else storage().setItem(key, value)
  } catch {
    // Storage is blocked, so the choice lasts until the app closes.
  }
}

export function saveSettings(): void {
  keep(() => localStorage, KEY, JSON.stringify(ownSettings()))
  keep(() => localStorage, FIRST, link.unsent ? 'yes' : undefined)
  keep(() => sessionStorage, LINK, link.own && JSON.stringify(settings))
}

/** Sanskrit in the learner's chosen script and spelling. `before` is what comes just before in the same word. */
export const show = (roman: string, before = ''): string => showIn(settings.script, roman, before)

export function showIn(script: Script, roman: string, before = ''): string {
  const text = settings.tones === 'off' && hasTones(roman) ? withoutTones(roman) : roman
  if (script !== 'roman') return toScript(text, script, before)
  return romanTones(settings.longMarks === 'marked' ? withLongMarks(text) : text)
}
