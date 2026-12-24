/** Turns text into the joined letters of a typeface. A PDF holds drawn letters, not text, so this cannot be left to the reader's device. */
import * as hb from 'harfbuzzjs'
import { writeTrueType, type FontFile } from './fonts'

export interface Glyph {
  id: number
  /** All in thousandths of the size of the letters. */
  advance: number
  dx: number
  dy: number
}

/** Letters of one typeface. */
export interface Run {
  font: number
  glyphs: Glyph[]
  text: string
  /** One letter for each glyph, in order, so a PDF reader can copy the text without help. */
  plain: boolean
}

export interface Shaped {
  runs: Run[]
  width: number
  text: string
}

interface Face {
  font: hb.Font
  covers: Set<number>
  scale: number
  /** The width of a glyph on its own. */
  widths: Map<number, number>
  /** What a glyph stands for, for copying and searching. */
  letters: Map<number, string>
}

/** Signs that belong to the letter before them. */
const JOINS = /[\p{M}\u200c\u200d]/u
/** A whole book repeats the same words over and over. */
const REMEMBER = 20_000

export class Shaper {
  readonly faces: Face[] = []
  readonly missing = new Set<string>()
  #buffer = new hb.Buffer()
  #known = new Map<string, Shaped>()

  add(file: FontFile): void {
    const face = new hb.Face(new hb.Blob(writeTrueType(file.tables)))
    const units = new DataView(file.tables.get('head')!.buffer, file.tables.get('head')!.byteOffset).getUint16(18)
    this.faces.push({ font: new hb.Font(face), covers: new Set(face.collectUnicodes()), scale: 1000 / units, widths: new Map(), letters: new Map() })
    this.#known.clear() // A new typeface may have letters that were missing before.
  }

  /** The width of a glyph on its own, which the PDF must state for every glyph it uses. */
  widthOf(face: Face, id: number): number {
    let width = face.widths.get(id)
    if (width === undefined) face.widths.set(id, (width = Math.round(face.font.glyphHAdvance(id) * face.scale)))
    return width
  }

  shape(text: string): Shaped {
    const before = this.#known.get(text)
    if (before) return before
    const runs = this.#split(text).map(({ font, text }) => this.#run(font, text))
    const shaped = { runs, text, width: runs.reduce((sum, { glyphs }) => glyphs.reduce((all, { advance }) => all + advance, sum), 0) }
    if (this.#known.size > REMEMBER) this.#known.clear()
    this.#known.set(text, shaped)
    return shaped
  }

  #split(text: string): { font: number; text: string }[] {
    const parts: { font: number; text: string }[] = []
    for (const letter of text) {
      const code = letter.codePointAt(0)!
      const last = parts.at(-1)
      let font = last && (JOINS.test(letter) || letter === ' ') && this.faces[last.font]!.covers.has(code) ? last.font : this.faces.findIndex(({ covers }) => covers.has(code))
      if (font < 0) {
        this.missing.add(letter)
        font = last?.font ?? 0
      }
      if (last?.font === font) last.text += letter
      else parts.push({ font, text: letter })
    }
    return parts
  }

  #run(font: number, text: string): Run {
    const face = this.faces[font]!
    const buffer = this.#buffer
    buffer.reset()
    buffer.addText(text)
    buffer.guessSegmentProperties()
    hb.shape(face.font, buffer)
    const infos = buffer.getGlyphInfos()
    const positions = buffer.getGlyphPositions()
    const glyphs = infos.map(({ codepoint: id }, i): Glyph => {
      const { xAdvance, xOffset, yOffset } = positions[i]!
      this.widthOf(face, id)
      return { id, advance: xAdvance * face.scale, dx: xOffset * face.scale, dy: yOffset * face.scale }
    })
    const plain = infos.length === text.length && infos.every(({ cluster }, i) => cluster === i)
    for (const [i, { codepoint: id, cluster }] of infos.entries()) {
      const alone = infos[i - 1]?.cluster !== cluster && infos[i + 1]?.cluster !== cluster
      if (alone && !face.letters.has(id)) face.letters.set(id, text.slice(cluster, infos[i + 1]?.cluster ?? text.length))
    }
    return { font, glyphs, text, plain }
  }
}
