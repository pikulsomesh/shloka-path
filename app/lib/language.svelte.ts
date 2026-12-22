import type { Language } from '../meanings/languages'
import { type Labels, useLabels } from './labels'
import { settings } from './settings.svelte'

/** Addresses only. A file is fetched, and kept for offline use, when its language is chosen. */
const files = import.meta.glob<string>('../../content/labels/*.json', { query: '?url', import: 'default', eager: true })
const fileOf = (language: string): string | undefined => files[`../../content/labels/${language}.json`]

/** Whether the menus and buttons can be shown in a language. Another one only needs its file in content/labels. */
export const hasLabels = (language: Language): boolean => fileOf(language) !== undefined

let loaded = $state.raw<Partial<Record<Language, Labels>>>({})
const busy = new Set<Language>()

const wanted = (): Language => (settings.menus === 'on' && hasLabels(settings.meanings) ? settings.meanings : 'en')
/** The language that menus and buttons are in now. It is English until the chosen one has arrived. */
export const menuLanguage = (): Language => {
  const language = wanted()
  return loaded[language] ? language : 'en'
}

useLabels(() => {
  const language = menuLanguage()
  return { language, labels: loaded[language] }
})

async function load(): Promise<void> {
  const language = wanted()
  const url = fileOf(language)
  if (!url || loaded[language] || busy.has(language)) return
  busy.add(language)
  try {
    const response = await fetch(url)
    if (response.ok) loaded = { ...loaded, [language]: await response.json() }
    // On a first visit the service worker starts too late to have kept the file, so it gets a second chance.
    const worker = navigator.serviceWorker
    if (worker && !worker.controller) worker.addEventListener('controllerchange', () => void fetch(url).catch(() => {}), { once: true })
  } catch {
    // English is shown, and the file is asked for again when the connection returns.
  } finally {
    busy.delete(language)
  }
}

const PATIENCE = 2000

/** Waits a moment for the chosen language, so that the app does not open in English and then change. */
export const languageReady = (): Promise<unknown> | undefined =>
  wanted() === 'en' ? undefined : Promise.race([load(), new Promise((late) => setTimeout(late, PATIENCE))])

/** Fetches a language as soon as it is chosen, and tells browsers and screen readers which one is shown. */
export function followLanguage(): void {
  $effect.root(() => {
    $effect(() => void load())
    $effect.pre(() => {
      document.documentElement.lang = menuLanguage()
    })
  })
  window.addEventListener('online', () => void load())
}
