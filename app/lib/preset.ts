import { languages, type Language } from '../meanings/languages'
import { scripts, type Script } from './scripts'

/** The public address of the app. A shared link leads to it, wherever it was shared from. */
export const APP = 'https://pikulsomesh.github.io/shloka-path/'

/**
 * What a link asks for: ?language=or&script=odia before the # of the page. They stand there, and not in the page's own
 * address, so that a copy of the app from before this existed still opens the page.
 */
export interface Preset {
  language?: Language
  script?: Script
}

const LANGUAGE = 'language'
const SCRIPT = 'script'

/** Reads the end of an address. Anything the app does not know is left out. */
export function readPreset(search: string): Preset {
  const asked = new URLSearchParams(search)
  const language = asked.get(LANGUAGE)?.toLowerCase() ?? ''
  const script = asked.get(SCRIPT)?.toLowerCase() ?? ''
  return {
    ...(Object.hasOwn(languages, language) && { language: language as Language }),
    ...(Object.hasOwn(scripts, script) && { script: script as Script }),
  }
}

/** The address without what readPreset reads, or nothing if it has none of it. */
export function withoutPreset(address: string): string | undefined {
  const url = new URL(address)
  if (!url.searchParams.has(LANGUAGE) && !url.searchParams.has(SCRIPT)) return
  url.searchParams.delete(LANGUAGE)
  url.searchParams.delete(SCRIPT)
  return url.href
}

/** A link to a page, such as "#/verse/vsn-names-7", that opens in this language and script. */
export const linkTo = (hash: string, { language, script }: Required<Preset>, app = APP): string =>
  `${app}?${LANGUAGE}=${language}&${SCRIPT}=${script}${hash}`
