/** The typefaces that are put inside a downloaded file, so that every letter shows on any device. */
import latinExt from '@fontsource/gentium-plus/files/gentium-plus-latin-ext-400-normal.woff?url'
import latin from '@fontsource/gentium-plus/files/gentium-plus-latin-400-normal.woff?url'
import malayalam from '@fontsource/gayathri/files/gayathri-malayalam-400-normal.woff?url'
import gujarati from '@fontsource/noto-serif-gujarati/files/noto-serif-gujarati-gujarati-400-normal.woff?url'
import odia from '@fontsource/noto-serif-oriya/files/noto-serif-oriya-oriya-400-normal.woff?url'
import bengali from '@fontsource/tiro-bangla/files/tiro-bangla-bengali-400-normal.woff?url'
import devanagari from '@fontsource/tiro-devanagari-sanskrit/files/tiro-devanagari-sanskrit-devanagari-400-normal.woff?url'
import kannada from '@fontsource/tiro-kannada/files/tiro-kannada-kannada-400-normal.woff?url'
import tamil from '@fontsource/tiro-tamil/files/tiro-tamil-tamil-400-normal.woff?url'
import telugu from '@fontsource/tiro-telugu/files/tiro-telugu-telugu-400-normal.woff?url'
import { unsqueeze } from './copy'

interface Known {
  family: string
  url: string
  /** The letters that call for this typeface. */
  letters: RegExp
}

// The same typefaces as on the screen, in the older WOFF format, which a browser can unpack by itself. tools/build-sw.mjs knows them by that ending.
// The dandas । and ॥ are shared by all Indian scripts, and most of these typefaces have them.
const KNOWN: Known[] = [
  { family: 'Gentium Plus', url: latin, letters: /[\u0000-\u00ff]/ },
  { family: 'Gentium Plus Ext', url: latinExt, letters: /[\u0100-\u02ba\u0300-\u036f\u1e00-\u1eff\ua789]/ },
  { family: 'Noto Serif Oriya', url: odia, letters: /[\u0b00-\u0b7f]/ },
  { family: 'Tiro Bangla', url: bengali, letters: /[\u0980-\u09ff]/ },
  { family: 'Noto Serif Gujarati', url: gujarati, letters: /[\u0a80-\u0aff]/ },
  { family: 'Tiro Kannada', url: kannada, letters: /[\u0c80-\u0cff]/ },
  { family: 'Gayathri', url: malayalam, letters: /[\u0d00-\u0d7f]/ },
  { family: 'Tiro Tamil', url: tamil, letters: /[\u0b80-\u0bff]/ },
  { family: 'Tiro Telugu', url: telugu, letters: /[\u0c00-\u0c7f]/ },
  { family: 'Tiro Devanagari Sanskrit', url: devanagari, letters: /[\u0900-\u0963\u0966-\u097f\u1cd0-\u1cf9]/ },
]
const DEVANAGARI = KNOWN.at(-1)!
const DANDA = /[\u0964\u0965]/
/** These have no danda of their own. */
const WITHOUT_DANDA = new Set(['Gentium Plus', 'Gentium Plus Ext', 'Gayathri'])

export interface FontFile {
  family: string
  tables: Map<string, Uint8Array<ArrayBuffer>>
}

export type Fetcher = (url: string) => Promise<ArrayBuffer>
const download: Fetcher = async (url) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${response.status}`)
  return response.arrayBuffer()
}

/** Unpacks a WOFF file into the tables of a TrueType font. */
export async function readWoff(data: ArrayBuffer): Promise<Map<string, Uint8Array<ArrayBuffer>>> {
  const view = new DataView(data)
  if (view.getUint32(0) !== 0x774f4646) throw new Error('This is not a WOFF file')
  const tables = new Map<string, Uint8Array<ArrayBuffer>>()
  for (let i = 0; i < view.getUint16(12); i++) {
    const at = 44 + i * 20
    const [tag, offset, packed, length] = [0, 4, 8, 12].map((step) => view.getUint32(at + step)) as [number, number, number, number]
    const bytes = new Uint8Array(data, offset, packed)
    tables.set(String.fromCharCode(tag >>> 24, (tag >> 16) & 255, (tag >> 8) & 255, tag & 255), packed < length ? await unsqueeze(bytes, 'deflate') : bytes)
  }
  return tables
}

/** Writes a TrueType file, with all tables or only some. */
export function writeTrueType(tables: Map<string, Uint8Array<ArrayBuffer>>, only?: ReadonlySet<string>): Uint8Array<ArrayBuffer> {
  const kept = [...tables].filter(([tag]) => !only || only.has(tag)).sort(([a], [b]) => (a < b ? -1 : 1))
  const pad = (length: number) => (length + 3) & ~3
  const start = 12 + kept.length * 16
  const file = new Uint8Array(kept.reduce((sum, [, bytes]) => sum + pad(bytes.length), start))
  const view = new DataView(file.buffer)
  const power = 2 ** Math.floor(Math.log2(kept.length))
  view.setUint32(0, 0x00010000)
  view.setUint16(4, kept.length)
  view.setUint16(6, power * 16)
  view.setUint16(8, Math.log2(power))
  view.setUint16(10, (kept.length - power) * 16)
  let offset = start
  for (const [i, [tag, bytes]] of kept.entries()) {
    file.set(bytes, offset)
    let sum = 0
    for (let at = offset; at < offset + pad(bytes.length); at += 4) sum = (sum + view.getUint32(at)) >>> 0
    for (let c = 0; c < 4; c++) file[12 + i * 16 + c] = tag.charCodeAt(c)
    view.setUint32(16 + i * 16, sum)
    view.setUint32(20 + i * 16, offset)
    view.setUint32(24 + i * 16, bytes.length)
    offset += pad(bytes.length)
  }
  return file
}

/** The typefaces of one file. More are fetched as chapters bring new letters. */
export class Fonts {
  readonly files: FontFile[] = []
  #fetch: Fetcher
  constructor(fetcher = download) {
    this.#fetch = fetcher
  }

  /** Fetches what these letters need. True when that brought something new. */
  async need(letters: string): Promise<boolean> {
    const before = this.files.length
    const has = ({ family }: Known) => this.files.some((file) => file.family === family)
    const wanted = KNOWN.filter((font) => !has(font) && font.letters.test(letters))
    if (DANDA.test(letters) && !has(DEVANAGARI) && !wanted.includes(DEVANAGARI) && [...this.files, ...wanted].every(({ family }) => WITHOUT_DANDA.has(family)))
      wanted.push(DEVANAGARI)
    const files = await Promise.all(wanted.map(async ({ family, url }) => ({ family, tables: await readWoff(await this.#fetch(url)) })))
    this.files.push(...files)
    return this.files.length > before
  }
}
