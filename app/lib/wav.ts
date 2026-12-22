/** The start of a sound file that holds this many samples. */
export function wavHeader(length: number, rate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44)
  const view = new DataView(buffer)
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, length * 2, true)
  return buffer
}

export function toPcm(samples: Float32Array): Int16Array<ArrayBuffer> {
  const out = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i++) out[i] = Math.max(-1, Math.min(1, samples[i]!)) * 32767
  return out
}

/** One sound file from pieces that follow each other without a gap. */
export const wavOf = (pieces: Int16Array<ArrayBuffer>[], rate: number): Blob =>
  new Blob([wavHeader(pieces.reduce((sum, { length }) => sum + length, 0), rate), ...pieces], { type: 'audio/wav' })
