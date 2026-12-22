import type { Translations } from '../../content/types'
import { saveScriptFont, useScriptFont } from '../lib/script-fonts'
import { settings } from '../lib/settings.svelte'
import { fingerprint } from './fingerprint'
import { languages, type OtherLanguage } from './languages'

/** Which English string is meant. Words are found by their form in any text, because their meaning goes with it. */
export type Source =
  | { kind: 'verses' | 'names'; text: string; key: string; field: 'meaning' | 'explanation' | 'uncertain' }
  | { kind: 'words'; form: string }

let loaded = $state.raw<Partial<Record<OtherLanguage, Record<string, Translations>>>>({})
const status = $state({ failed: false })
const busy = new Set<OtherLanguage>()

/** True when the chosen language could not be fetched, so English is shown. */
export const loadFailed = (): boolean => status.failed

/** The translation in the chosen language, or nothing when there is none or the English has changed since. */
export function translate(source: Source, english: string): string | undefined {
  if (settings.meanings === 'en') return
  const texts = loaded[settings.meanings]
  if (!texts) return
  if (source.kind === 'words') {
    const key = `${source.form} | ${english}`
    for (const { words } of Object.values(texts)) if (words[key]) return words[key]
    return
  }
  const entry = texts[source.text]?.[source.kind][source.key]
  return entry?.of[source.field] === fingerprint(english) ? entry[source.field] : undefined
}

async function load(language: OtherLanguage) {
  const { script } = languages[language]
  useScriptFont(script)
  if (loaded[language] || busy.has(language)) return
  busy.add(language)
  status.failed = false
  try {
    const { filesOf } = await import('./files')
    const files = filesOf(language)
    const fetchAll = () => Promise.all(files.map(([, url]) => fetch(url)))
    const responses = await fetchAll()
    if (responses.some((response) => !response.ok)) throw new Error('A translation is missing')
    const bodies: Translations[] = await Promise.all(responses.map((response) => response.json()))
    loaded = { ...loaded, [language]: Object.fromEntries(files.map(([text], i) => [text, bodies[i]!])) }
    // On a first visit the service worker starts too late to have kept them, so it gets a second chance.
    const worker = navigator.serviceWorker
    if (worker && !worker.controller) {
      worker.addEventListener('controllerchange', () => { fetchAll().catch(() => {}); saveScriptFont(script) }, { once: true })
    }
  } catch {
    if (settings.meanings === language) status.failed = true
  } finally {
    busy.delete(language)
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
