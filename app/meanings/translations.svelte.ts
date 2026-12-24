import type { Translations } from '../../content/types'
import { saveScriptFont, useScriptFont } from '../lib/script-fonts'
import { settings } from '../lib/settings.svelte'
import { fingerprint } from './fingerprint'
import { languages, type Language, type OtherLanguage } from './languages'
import type { Source } from './sources'

let loaded = $state.raw<Partial<Record<OtherLanguage, Record<string, Translations>>>>({})
/** The translations of the text on the screen, which come before all the others, so that nobody waits for a hundred files. */
let first = $state.raw<Partial<Record<OtherLanguage, Record<string, Translations>>>>({})
const status = $state({ failed: false })
const busy = new Map<OtherLanguage, Promise<boolean>>()

/** True when the chosen language could not be fetched, so English is shown. */
export const loadFailed = (): boolean => status.failed

/** True when the translations in the chosen language are here. Never for English, which has none. */
export const isLoaded = (): boolean => settings.meanings !== 'en' && !!loaded[settings.meanings]

/** What has been loaded for a language. It is another object once more has arrived. */
export const translationsOf = (language: string): unknown => loaded[language as OtherLanguage]

/** The same for the text on the screen, which may be here before the rest. Changes whenever its lines may take another height. */
export const arrivedOf = (language: string): unknown => translationsOf(language) ?? first[language as OtherLanguage]

/** The translation in the chosen language, or nothing when there is none or the English has changed since. */
export function translate(source: Source, english: string, language: Language = settings.meanings): string | undefined {
  if (language === 'en') return
  const texts = loaded[language] ?? first[language]
  if (!texts) return
  if (source.kind === 'words') {
    const key = `${source.form} | ${english}`
    for (const { words } of Object.values(texts)) if (words[key]) return words[key]
    return
  }
  const entry = texts[source.text]?.[source.kind][source.key]
  return entry?.of[source.field] === fingerprint(english) ? entry[source.field] : undefined
}

/** Fetches the translations of a language. False when they could not be fetched. */
export async function load(language: OtherLanguage): Promise<boolean> {
  useScriptFont(languages[language].script)
  if (loaded[language]) return true
  const coming = busy.get(language) ?? fetchLanguage(language).finally(() => busy.delete(language))
  busy.set(language, coming)
  return coming
}

/** Whether the address is that of a text, or of one of its verses, such as #/read/vsn-names-43. */
const isOpen = (text: string): boolean => location.hash.split('/').some((part) => part === text || part.startsWith(`${text}-`))

async function fetchLanguage(language: OtherLanguage): Promise<boolean> {
  const { script } = languages[language]
  status.failed = false
  try {
    const { filesOf } = await import('./files')
    const files = filesOf(language)
    const fetchAll = () => Promise.all(files.map(([, url]) => fetch(url)))
    const read = async (some: typeof files): Promise<Record<string, Translations>> =>
      Object.fromEntries(await Promise.all(some.map(async ([text, url]) => {
        const response = await fetch(url)
        if (!response.ok) throw new Error('A translation is missing')
        return [text, (await response.json()) as Translations] as const
      })))
    const open = await read(files.filter(([text]) => isOpen(text)))
    first = { ...first, [language]: open }
    loaded = { ...loaded, [language]: { ...open, ...(await read(files.filter(([text]) => !(text in open)))) } }
    // On a first visit the service worker starts too late to have kept them, so it gets a second chance.
    const worker = navigator.serviceWorker
    if (worker && !worker.controller) {
      worker.addEventListener('controllerchange', () => { fetchAll().catch(() => {}); saveScriptFont(script) }, { once: true })
    }
    return true
  } catch {
    if (settings.meanings === language) status.failed = true
    return false
  }
}

const loadChosen = () => { if (settings.meanings !== 'en') void load(settings.meanings) }

/** Fetches a language as soon as it is chosen, and again when a lost connection returns. */
export function followChoice(): void {
  $effect.root(() => {
    $effect(() => {
      status.failed = false
      loadChosen()
    })
  })
  window.addEventListener('online', loadChosen)
}
