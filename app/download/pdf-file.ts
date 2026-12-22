/** The parts of a PDF file: numbered objects, and a table that says where each one starts. */
import { squeeze } from './copy'

const encoder = new TextEncoder()

/** Text as PDF wants it in a title or a bookmark. */
export const hex = (text: string): string => {
  let out = ''
  for (let i = 0; i < text.length; i++) out += text.charCodeAt(i).toString(16).padStart(4, '0')
  return `<feff${out}>`
}

/** A number with at most two decimals. */
export const num = (value: number): string => String(Math.round(value * 100) / 100)

export class PdfFile {
  #parts: BlobPart[] = []
  #length = 0
  #offsets: number[] = [0]

  constructor() {
    this.#write('%PDF-1.7\n')
    this.#write(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])) // Tells mail programs that this is not plain text.
  }

  #write(part: string | Uint8Array<ArrayBuffer>): void {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part
    this.#parts.push(bytes)
    this.#length += bytes.length
  }

  /** A number for an object that is written later. */
  reserve(): number {
    return this.#offsets.push(-1) - 1
  }

  object(body: string, id = this.reserve()): number {
    this.#offsets[id] = this.#length
    this.#write(`${id} 0 obj\n${body}\nendobj\n`)
    return id
  }

  async stream(data: string | Uint8Array<ArrayBuffer>, entries = '', id = this.reserve()): Promise<number> {
    const packed = await squeeze(typeof data === 'string' ? encoder.encode(data) : data, 'deflate')
    this.#offsets[id] = this.#length
    this.#write(`${id} 0 obj\n<< /Length ${packed.length} /Filter /FlateDecode ${entries} >>\nstream\n`)
    this.#write(packed)
    this.#write('\nendstream\nendobj\n')
    return id
  }

  finish(root: number, info: number): Blob {
    const start = this.#length
    const rows = this.#offsets.map((offset, i) => (i === 0 ? '0000000000 65535 f \n' : `${String(offset).padStart(10, '0')} 00000 n \n`))
    this.#write(`xref\n0 ${rows.length}\n${rows.join('')}trailer\n<< /Size ${rows.length} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`)
    return new Blob(this.#parts, { type: 'application/pdf' })
  }
}
