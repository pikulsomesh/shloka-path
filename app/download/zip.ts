/** Writes a ZIP file, which is what an e-book is. */
import { squeeze } from './copy'

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
function checksum(data: Uint8Array): number {
  let sum = 0xffffffff
  for (const byte of data) sum = TABLE[(sum ^ byte) & 255]! ^ (sum >>> 8)
  return (sum ^ 0xffffffff) >>> 0
}

const encoder = new TextEncoder()
/** Numbers of two or four bytes, lowest byte first. */
const fields = (...values: [size: 2 | 4, value: number][]): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(values.flatMap(([size, value]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 255)))

export class Zip {
  #parts: BlobPart[] = []
  #length = 0
  #index: Uint8Array<ArrayBuffer>[] = []

  #write(...parts: Uint8Array<ArrayBuffer>[]): void {
    for (const part of parts) {
      this.#parts.push(part)
      this.#length += part.length
    }
  }

  async add(name: string, content: string | Uint8Array<ArrayBuffer>, plain = false): Promise<void> {
    const data = typeof content === 'string' ? encoder.encode(content) : content
    const packed = plain ? data : await squeeze(data, 'deflate-raw')
    const path = encoder.encode(name)
    // Version 2.0, names in UTF-8, packed or not, and 1 January 1980, because the date tells a reader nothing.
    const about = fields([2, 20], [2, plain ? 0 : 0x800], [2, plain ? 0 : 8], [2, 0], [2, 0x21], [4, checksum(data)], [4, packed.length], [4, data.length], [2, path.length], [2, 0])
    this.#index.push(fields([4, 0x02014b50], [2, 20]), about, fields([2, 0], [2, 0], [2, 0], [4, 0], [4, this.#length]), path)
    this.#write(fields([4, 0x04034b50]), about, path, packed)
  }

  finish(type: string): Blob {
    const start = this.#length
    const count = this.#index.length / 4
    this.#write(...this.#index)
    this.#write(fields([4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, this.#length - start], [4, start], [2, 0]))
    return new Blob(this.#parts, { type })
  }
}
