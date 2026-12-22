/** The typefaces of the Indian scripts, apart from Devanagari. Each is downloaded only when its script is chosen. */
import bengali from '@fontsource/tiro-bangla/files/tiro-bangla-bengali-400-normal.woff2?url'
import gujarati from '@fontsource/noto-serif-gujarati/files/noto-serif-gujarati-gujarati-400-normal.woff2?url'
import kannada from '@fontsource/tiro-kannada/files/tiro-kannada-kannada-400-normal.woff2?url'
import malayalam from '@fontsource/gayathri/files/gayathri-malayalam-400-normal.woff2?url'
import odia from '@fontsource/noto-serif-oriya/files/noto-serif-oriya-oriya-400-normal.woff2?url'
import tamil from '@fontsource/tiro-tamil/files/tiro-tamil-tamil-400-normal.woff2?url'
import telugu from '@fontsource/tiro-telugu/files/tiro-telugu-telugu-400-normal.woff2?url'
import { scripts, type Script } from './scripts'

// tools/build-sw.mjs lists the same files. app.css names the families.
const fonts: Partial<Record<Script, { family: string; url: string }>> = {
  bengali: { family: 'Tiro Bangla', url: bengali },
  gujarati: { family: 'Noto Serif Gujarati', url: gujarati },
  kannada: { family: 'Tiro Kannada', url: kannada },
  malayalam: { family: 'Gayathri', url: malayalam },
  odia: { family: 'Noto Serif Oriya', url: odia },
  tamil: { family: 'Tiro Tamil', url: tamil },
  telugu: { family: 'Tiro Telugu', url: telugu },
}
/** The family of a script that has a downloaded typeface. */
export const familyOf = (script: Script): string | undefined => fonts[script]?.family

const used = new Set<Script>()

/** Starts loading at once, so that the lines do not change shape after they are drawn. */
export function useScriptFont(script: Script): void {
  const font = fonts[script]
  if (!font || used.has(script)) return
  used.add(script)
  const [first] = scripts[script].own
  const block = first!.codePointAt(0)! & ~0x7f
  const range = `U+${block.toString(16)}-${(block + 0x7f).toString(16)}, U+200C-200D, U+25CC`
  const face = new FontFace(font.family, `url("${font.url}") format("woff2")`, { display: 'swap', unicodeRange: range })
  document.fonts.add(face)
  face.load().catch(() => used.delete(script)) // The device's own typeface is shown, and the next visit tries again.
}

/** Has the service worker keep the font. On a first visit it starts too late to see the download above. */
export function saveScriptFont(script: Script): void {
  const url = fonts[script]?.url
  if (url) fetch(url).catch(() => {})
}
