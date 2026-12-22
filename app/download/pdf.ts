/** Lays a copy out on pages and writes it as a PDF. */
import { breather, lettersOf, type Block, type Copy, type Word, type Work } from './copy'
import { Fonts, writeTrueType, type Fetcher } from './fonts'
import { hex, num, PdfFile } from './pdf-file'
import { Shaper, type Shaped } from './shaping'

export interface Look {
  /** The size of the verses, in points. */
  letters: number
  paper: 'a4' | 'letter' | 'a5'
}

const mm = (length: number) => (length * 72) / 25.4
const PAPER = {
  a4: { width: mm(210), height: mm(297), side: mm(18), top: mm(18), foot: mm(20) },
  letter: { width: 612, height: 792, side: mm(18), top: mm(18), foot: mm(20) },
  a5: { width: mm(148), height: mm(210), side: mm(12), top: mm(14), foot: mm(16) },
}

const INK = '0.13 0.1 0.09'
const MUTED = '0.42 0.35 0.31'
const MARK = '0.04 0.4 0.37'
const WASH = '0.82 0.93 0.91'

/** What the letters of a PDF need. The rest of a font file is for shaping, which is already done. */
const DRAWING = new Set(['glyf', 'loca', 'head', 'hhea', 'hmtx', 'maxp', 'cvt ', 'fpgm', 'prep'])

interface Style {
  size: number
  colour: string
  /** The height of a row, for each point of size. */
  leading: number
  before: number
  after: number
}

/** A stretch of letters that is never cut, unless it is wider than the page. */
interface Chunk {
  parts: { shaped: Shaped; long?: boolean; changed?: boolean; gap?: boolean }[]
  /** In points. */
  width: number
  /** A space stands before it. */
  apart: boolean
}

interface Row {
  height: number
  /** From the top of the row down to the line the letters stand on. */
  drop: number
  /** Drawing orders, for a page with its origin at the left of the row's letters. */
  draw: string
}

class Setter {
  readonly shaper = new Shaper()

  #chunk(parts: Chunk['parts'], apart: boolean, size: number): Chunk {
    return { parts, apart, width: parts.reduce((sum, { shaped }) => sum + shaped.width, 0) * (size / 1000) }
  }

  text(text: string, size: number): Chunk[] {
    return text.split(/ +/).filter(Boolean).map((word, i) => this.#chunk([{ shaped: this.shaper.shape(word) }], i > 0, size))
  }

  words(words: Word[], size: number): Chunk[] {
    return words.flatMap((word, w) => {
      const chunks: Chunk[] = []
      let parts: Chunk['parts'] = []
      const close = () => {
        if (parts.length) chunks.push(this.#chunk(parts, w > 0 && chunks.length === 0, size))
        parts = []
      }
      for (const { text, ...marks } of word) {
        parts.push({ shaped: this.shaper.shape(text), ...marks })
        if (marks.gap) close()
      }
      close()
      return chunks
    })
  }

  /** Cuts a chunk that is wider than the page between its written syllables. */
  #cut(chunk: Chunk, size: number, room: number): Chunk[] {
    if (chunk.width <= room) return [chunk]
    const small = chunk.parts.flatMap(({ shaped, ...marks }) => [...syllables.segment(shaped.text)].map(({ segment }) => ({ shaped: this.shaper.shape(segment), ...marks })))
    const out: Chunk[] = []
    let parts: Chunk['parts'] = []
    let width = 0
    for (const part of small) {
      const more = part.shaped.width * (size / 1000)
      if (parts.length && width + more > room) {
        out.push(this.#chunk(parts, chunk.apart && out.length === 0, size))
        parts = []
        width = 0
      }
      parts.push(part)
      width += more
    }
    out.push(this.#chunk(parts, chunk.apart && out.length === 0, size))
    return out
  }

  /** Fills rows. Each group stays on one row where it fits, and starts a new one where it does not. */
  rows(groups: Chunk[][], style: Style, room: number, hang = 0, colour = style.colour): Row[] {
    const { size } = style
    const space = this.shaper.shape(' ').width * (size / 1000)
    const rows: { chunk: Chunk; x: number }[][] = []
    let row: { chunk: Chunk; x: number }[] = []
    let x = 0
    const next = (start: number) => {
      if (row.length) rows.push(row)
      row = []
      x = start
    }
    for (const group of groups) {
      const width = group.reduce((sum, { width, apart }, i) => sum + width + (apart && i > 0 ? space : 0), 0)
      const gap = endsInGap(row) ? 0 : space * 1.6 // A quarter can end inside a word.
      if (row.length) {
        if (x + gap + width > room) next(0)
        else x += gap
      }
      for (const [i, whole] of group.entries())
        for (const chunk of this.#cut(whole, size, room - hang)) {
          const lead = chunk.apart && i > 0 && row.length ? space : 0
          if (row.length && x + lead + chunk.width > room) next(hang)
          else x += lead
          row.push({ chunk, x })
          x += chunk.width
        }
    }
    next(0)
    const height = size * style.leading
    return rows.map((row) => ({ height, drop: height * 0.5 + size * 0.32, draw: row.map(({ chunk, x }) => this.#draw(chunk, x, size, colour)).join('') }))
  }

  #draw(chunk: Chunk, start: number, size: number, colour: string): string {
    let out = ''
    let x = start
    for (const { shaped, long, changed, gap } of chunk.parts) {
      const width = shaped.width * (size / 1000)
      if (changed) out += `${WASH} rg ${num(x)} ${num(-size * 0.32)} ${num(width)} ${num(size * 1.3)} re f\n`
      if (long) out += `${MUTED} RG ${num(size * 0.045)} w ${num(x)} ${num(-size * (this.#low(shaped) ? 0.42 : 0.2))} m ${num(x + width)} ${num(-size * (this.#low(shaped) ? 0.42 : 0.2))} l S\n`
      out += this.letters(shaped, x, 0, size, gap || changed ? MARK : colour)
      x += width
    }
    return this.#named(chunk.parts.map(({ shaped }) => shaped), out)
  }

  /** Says what the drawn letters stand for, so that a copied or searched word comes out whole. */
  #named(some: Shaped[], drawing: string): string {
    if (some.every(({ runs }) => runs.every(({ plain }) => plain)) && some.length < 2) return drawing
    return `/Span << /ActualText ${hex(some.map(({ text }) => text).join(''))} >> BDC\n${drawing}EMC\n`
  }

  /** Indian letters carry signs below, so the line goes lower. The first two typefaces are Roman. */
  #low(shaped: Shaped): boolean {
    return (shaped.runs[0]?.font ?? 0) > 1
  }

  letters(shaped: Shaped, x: number, y: number, size: number, colour: string): string {
    let out = `BT ${colour} rg\n`
    for (const run of shaped.runs) {
      const face = this.shaper.faces[run.font]!
      out += `/F${run.font} ${num(size)} Tf 1 0 0 1 ${num(x)} ${num(y)} Tm\n`
      let rise = 0
      let pen = 0 // Where the PDF has got to, in thousandths. It only knows the width of each glyph on its own.
      let wanted = 0
      let array = ''
      let codes = ''
      const flushCodes = () => {
        if (codes) array += `<${codes}>`
        codes = ''
      }
      const flush = () => {
        flushCodes()
        if (array) out += `[${array}] TJ\n`
        array = ''
      }
      for (const { id, advance, dx, dy } of run.glyphs) {
        if (dy !== rise) {
          flush()
          out += `${num((dy * size) / 1000)} Ts\n`
          rise = dy
        }
        const move = wanted + dx - pen
        if (Math.abs(move) >= 0.5) {
          flushCodes()
          array += num(-move)
          pen += move
        }
        codes += id.toString(16).padStart(4, '0')
        pen += this.shaper.widthOf(face, id)
        wanted += advance
      }
      x += (wanted * size) / 1000
      flush()
      if (rise) out += '0 Ts\n'
    }
    return `${out}ET\n`
  }
}

const syllables = new Intl.Segmenter('hi', { granularity: 'grapheme' })
const endsInGap = (row: { chunk: Chunk }[]) => row.at(-1)?.chunk.parts.at(-1)?.gap === true
const isIndian = /[\u0900-\u0dff]/

export async function makePdf(copy: Copy, look: Look, { progress, signal }: Work = {}, fetcher?: Fetcher): Promise<Blob> {
  const page = PAPER[look.paper]
  const room = page.width - 2 * page.side
  const fonts = new Fonts(fetcher)
  const setter = new Setter()
  const rest = breather(signal)
  const file = new PdfFile()
  const tree = file.reserve()
  const resources = file.reserve()

  const need = async (letters: string) => {
    if (await fonts.need(letters)) for (const font of fonts.files.slice(setter.shaper.faces.length)) setter.shaper.add(font)
  }
  // Roman letters first, because spaces, digits and hyphens come from there.
  await need('a')
  await need(`ā${copy.title}${copy.titleInScript ?? ''}${copy.language ?? ''}${copy.notes.join('')}${copy.credits.join('')}${copy.unreviewed}${copy.chapters.map(({ title, group = '' }) => title + group).join('')}`)

  const leading = (text: string, roman: number, indian: number) => (isIndian.test(text) ? indian : roman)
  const small = look.paper === 'a5' ? 0.92 : 1
  const plain = (text: string, size: number, colour: string, before = 0, after = 0): Style =>
    ({ size: size * small, colour, leading: leading(text, 1.4, 1.65), before, after })

  const pages: number[] = []
  let drawn = ''
  let y = 0 // How much of the page is used.
  const height = page.height - page.top - page.foot
  const outline: { title: string; group?: string; page: number; top: number }[] = []

  async function endPage() {
    const size = 8.5
    const foot = page.foot * 0.45
    const number = setter.shaper.shape(String(pages.length + 1))
    drawn += setter.letters(number, page.width - page.side - (number.width * size) / 1000, foot, size, MUTED)
    if (copy.unreviewed) drawn += setter.letters(setter.shaper.shape(copy.unreviewed), page.side, foot, size, MUTED)
    const contents = await file.stream(drawn)
    pages.push(file.object(`<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${num(page.width)} ${num(page.height)}] /Resources ${resources} 0 R /Contents ${contents} 0 R >>`))
    drawn = ''
    y = 0
  }

  interface Placed { rows: Row[]; x: number; before: number; after: number }
  const tall = (blocks: Placed[]) => blocks.reduce((sum, { rows, before, after }) => sum + before + after + rows.reduce((all, { height }) => all + height, 0), 0)

  /** Puts blocks on the page, together where they fit on one. */
  async function place(blocks: Placed[], reserve = 0) {
    const total = tall(blocks) + reserve
    if (y > 0 && y + total > height && total <= height) await endPage()
    for (const { rows, x, before, after } of blocks) {
      if (y > 0) y += before
      for (const row of rows) {
        if (y > 0 && y + row.height > height) await endPage()
        drawn += `q 1 0 0 1 ${num(page.side + x)} ${num(page.height - page.top - y - row.drop)} cm\n${row.draw}Q\n`
        y += row.height
      }
      y += after
    }
  }

  /** A verse stays whole, but a long list of its words may run on to the next page. The words stand last, before the meaning. */
  async function together(blocks: Placed[], words: number) {
    const loose = words > 4 ? words - 3 : 0
    await place(blocks.slice(0, blocks.length - loose))
    for (const block of blocks.slice(blocks.length - loose)) await place([block])
  }

  const paragraph = (text: string, style: Style, x = 0): Placed => ({ rows: setter.rows([setter.text(text, style.size)], style, room - x), x, before: style.before, after: style.after })

  function set(block: Block): Placed {
    if (block.kind === 'line') {
      const size = look.letters
      const style = { size, colour: INK, leading: leading(lettersOf(block), 1.55, 1.8), before: 0, after: 0 }
      const groups = block.quarters.map((words) => setter.words(words, size))
      if (block.end) groups.at(-1)?.push(...setter.text(block.end, size).map((chunk) => ({ ...chunk, apart: true })))
      return { rows: setter.rows(groups, style, room, size), x: 0, before: 0, after: 0 }
    }
    if (block.kind === 'word') {
      const style = plain(block.word + block.meaning, 10.5, INK)
      const text = `${block.number ? `${block.number} ` : ''}${block.word} = ${block.meaning}`
      return { rows: setter.rows([setter.text(text, style.size)], style, room - 8, 12), x: 8, before: 0, after: 1 }
    }
    const { kind, text } = block
    if (kind === 'number') return paragraph(text, plain(text, 9.5, MUTED))
    if (kind === 'meaning') return paragraph(text, plain(text, 11, INK, 3))
    if (kind === 'note') return paragraph(text, plain(text, 9.5, MUTED, 2, 2))
    const share = kind === 'speaker' ? 0.85 : kind === 'second' ? 0.72 : 0.9
    return paragraph(text, { size: look.letters * share, colour: MUTED, leading: leading(text, 1.45, 1.7), before: 0, after: kind === 'second' ? 3 : 0 })
  }

  const title = copy.titleInScript ?? copy.title
  await place([paragraph(title, plain(title, 25, INK, 0, 8))])
  const second = [copy.titleInScript && copy.title, copy.language].filter(Boolean).join(' · ')
  if (second) await place([paragraph(second, plain(second, 13, MUTED, 0, 8))])
  for (const note of copy.notes) await place([paragraph(note, plain(note, 9.5, MUTED, 0, 4))])

  let group: string | undefined
  for (const [c, chapter] of copy.chapters.entries()) {
    signal?.throwIfAborted()
    const verses = await chapter.load()
    await need(verses.flat().map(lettersOf).join(''))
    const heading: Placed[] = []
    if (chapter.group && chapter.group !== group) heading.push(paragraph(chapter.group, plain(chapter.group, 20, INK, 26, 4)))
    if (chapter.title && (copy.chapters.length > 1 || chapter.group)) heading.push(paragraph(chapter.title, plain(chapter.title, 15, INK, 18, 6)))
    for (const [v, verse] of verses.entries()) {
      const blocks = verse.map(set)
      blocks.at(-1)!.after += look.letters * 0.7
      if (v === 0) {
        // The bookmark needs to know the page, so the heading and its first verse are placed as one.
        const first = [...heading, ...blocks]
        if (y > 0 && y + Math.min(tall(first), height * 0.4) > height) await endPage()
        if (heading.length) outline.push({ title: chapter.title, ...(chapter.group && { group: chapter.group }), page: pages.length, top: page.height - page.top - y })
        await together(first, verse.filter(({ kind }) => kind === 'word').length)
      } else await together(blocks, verse.filter(({ kind }) => kind === 'word').length)
      await rest()
      if (v % 20 === 0) progress?.((c + v / verses.length) / copy.chapters.length)
    }
    group = chapter.group
  }
  const credits = copy.credits.map((text, i) => paragraph(text, plain(text, 9.5, MUTED, i === 0 ? 24 : 0, 4)))
  await place(credits)
  await endPage()

  // The bookmarks, with the chapters of a long book under their part.
  const bookmarks = file.reserve()
  const here = ({ page, top }: { page: number; top: number }) => `/Dest [${pages[page]} 0 R /XYZ null ${num(Math.min(top + 8, 10_000))} null]`
  interface Mark { title: string; at: { page: number; top: number }; below: Mark[] }
  const marks: Mark[] = []
  for (const at of outline) {
    if (at.group === undefined) marks.push({ title: at.title, at, below: [] })
    else {
      if (marks.at(-1)?.title !== at.group) marks.push({ title: at.group, at, below: [] })
      marks.at(-1)!.below.push({ title: at.title, at, below: [] })
    }
  }
  function writeMarks(list: Mark[], parent: number): string {
    if (!list.length) return ''
    const ids = list.map(() => file.reserve())
    for (const [i, { title, at, below }] of list.entries()) {
      const inner = writeMarks(below, ids[i]!)
      file.object(`<< /Title ${hex(title)} /Parent ${parent} 0 R ${i > 0 ? `/Prev ${ids[i - 1]} 0 R` : ''} ${i < ids.length - 1 ? `/Next ${ids[i + 1]} 0 R` : ''} ${here(at)} ${inner} >>`, ids[i])
    }
    return `/First ${ids[0]} 0 R /Last ${ids.at(-1)} 0 R /Count ${parent === bookmarks ? ids.length : -ids.length}`
  }
  file.object(`<< /Type /Outlines ${writeMarks(marks, bookmarks)} >>`, bookmarks)

  const fontIds: number[] = []
  for (const [i, { family, tables }] of fonts.files.entries()) fontIds.push(await writeFont(file, setter.shaper, i, family, tables))
  file.object(`<< /Font << ${fontIds.map((id, i) => `/F${i} ${id} 0 R`).join(' ')} >> >>`, resources)
  file.object(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((id) => `${id} 0 R`).join(' ')}] >>`, tree)
  const root = file.object(
    `<< /Type /Catalog /Pages ${tree} 0 R /Lang (${copy.lang}) /ViewerPreferences << /DisplayDocTitle true >> ${marks.length ? `/Outlines ${bookmarks} 0 R /PageMode /UseOutlines` : ''} >>`,
  )
  const made = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  const info = file.object(`<< /Title ${hex(copy.title)} /Creator (Shloka Path) /CreationDate (D:${made}Z) >>`)
  progress?.(1)
  return file.finish(root, info)
}

async function writeFont(file: PdfFile, shaper: Shaper, index: number, family: string, tables: Map<string, Uint8Array<ArrayBuffer>>): Promise<number> {
  const face = shaper.faces[index]!
  const data = writeTrueType(tables, DRAWING)
  const name = `SHLOKA+${family.replaceAll(' ', '')}`
  const table = (tag: string) => new DataView(tables.get(tag)!.buffer, tables.get(tag)!.byteOffset)
  const scale = (value: number) => Math.round(value * face.scale)
  const box = [36, 38, 40, 42].map((at) => scale(table('head').getInt16(at)))
  const program = await file.stream(data, `/Length1 ${data.length}`)
  const descriptor = file.object(
    `<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${box.join(' ')}] /ItalicAngle 0 /Ascent ${scale(table('hhea').getInt16(4))} /Descent ${scale(table('hhea').getInt16(6))} /CapHeight 700 /StemV 80 /FontFile2 ${program} 0 R >>`,
  )
  const used = [...face.widths].sort(([a], [b]) => a - b)
  const letters = file.object(
    `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /DW 1000 /W [${used.map(([id, width]) => `${id} [${width}]`).join(' ')}] /CIDToGIDMap /Identity >>`,
  )
  const known = [...face.letters].sort(([a], [b]) => a - b)
  const groups: string[] = []
  // The format allows a hundred rows at a time.
  for (let i = 0; i < known.length; i += 100) {
    const some = known.slice(i, i + 100)
    groups.push(`${some.length} beginbfchar\n${some.map(([id, text]) => `<${id.toString(16).padStart(4, '0')}> ${hex(text).replace('feff', '')}`).join('\n')}\nendbfchar`)
  }
  const unicode = await file.stream(
    `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n${groups.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`,
  )
  return file.object(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${letters} 0 R] /ToUnicode ${unicode} 0 R >>`)
}
