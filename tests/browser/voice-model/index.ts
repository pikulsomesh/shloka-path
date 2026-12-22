// Tiny stand-ins for the computer voice. make.py makes the models, and the list of melodies is written here.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'
import type { VoiceFiles } from '../../../app/device-voice/files.ts'

const folder = fileURLToPath(new URL('.', import.meta.url))
const FRAMES = 300

const melody = { mel_frames: 8, ref_audio_len: 8, ref_len_sec: 0.09, sec_per_syll: 0.05, ref_rms: 0.12, ref_tokens: [1, 2], byte_offset: 0 }
const list = {
  entries: Object.fromEntries(['anuṣṭubh', 'upajāti', 'vaṃśastha', 'vasantatilakā', 'mālinī', 'śārdūlavikrīḍita', 'sragdharā', 'gadya'].map((name) => [name, melody])),
  primes: { prime_jaya: melody },
  vocab_char_map: { ನ: 3 },
  y0_seed60: { byte_offset: 0, frames: FRAMES },
}

const bodies = {
  'list.json': Buffer.from(JSON.stringify(list)),
  'bank.bin': Buffer.alloc(FRAMES * 100 * 2),
  ...Object.fromEntries(['reader.onnx', 'painter.onnx', 'singer.onnx'].map((name) => [name, readFileSync(folder + name)])),
} as Record<string, Buffer>

const describe = (name: string) => ({ name, size: bodies[name]!.length, sha256: createHash('sha256').update(bodies[name]!).digest('hex') })

/** Stands in for Hugging Face. `gate` holds back the largest file until it is opened. */
export async function serveVoice() {
  const asked: string[] = []
  let gate = Promise.resolve()
  let broken = false
  const server = createServer(async (request, response) => {
    const name = request.url!.slice(1)
    asked.push(name)
    if (name === 'painter.onnx') await gate
    response.setHeader('access-control-allow-origin', '*')
    if (broken) response.writeHead(503)
    response.end(bodies[name])
  })
  await new Promise<void>((done) => server.listen(0, done))
  const files: VoiceFiles = {
    revision: 'test',
    baseUrl: `http://localhost:${(server.address() as AddressInfo).port}/`,
    bank: describe('bank.bin'),
    list: describe('list.json'),
    reader: describe('reader.onnx'),
    painter: describe('painter.onnx'),
    singer: describe('singer.onnx'),
  }
  return {
    asked,
    voice: { files, backend: 'cpu' as const },
    /** Returns what opens the gate again. */
    shut() {
      let open = () => {}
      gate = new Promise((done) => (open = done))
      return open
    },
    fail: (now: boolean) => void (broken = now),
    close() {
      server.closeAllConnections()
      server.close()
    },
  }
}
