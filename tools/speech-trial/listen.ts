// Runs the browser's listening model over the trial clips and saves its raw output,
// so that a change to the scoring can be measured again without repeating the slow part.
// Usage: node tools/speech-trial/listen.ts <folder of clips> <folder of model files> <output folder>
// Needs ffmpeg and onnxruntime-web, the same engine that the app uses.

import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, parse } from 'node:path'
import { gzipSync } from 'node:zlib'
import * as ort from 'onnxruntime-web'
import { padSilence } from '../../app/coach/audio.ts'

const [clips, model, out] = process.argv.slice(2)
ort.env.wasm.numThreads = 1

const load = (name: string) => ort.InferenceSession.create(readFileSync(join(model, name)))
const prepare = await load('preprocessor.onnx')
const listen = await load('sushrota_sanskrit_ctc_int8.onnx')

const names: Record<string, string> = JSON.parse(readFileSync(join(model, 'sanskrit_vocab.json'), 'utf8'))
const vocab = Array.from({ length: Object.keys(names).length }, (_, i) => names[i])
if (vocab.length !== 257 || vocab.includes(undefined as never)) throw new Error('Unexpected vocabulary')

mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'vocab.json'), JSON.stringify(vocab))
const index: Record<string, { frames: number; classes: number; clipSeconds: number; listenSeconds: number }> = {}

for (const file of readdirSync(clips).filter((f) => f.endsWith('.mp3')).sort()) {
  const id = parse(file).name
  const raw = execFileSync(
    'ffmpeg',
    ['-loglevel', 'error', '-i', join(clips, file), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'],
    { maxBuffer: 1 << 28 },
  )
  const pcm = new Float32Array(new Uint8Array(raw).buffer)
  const padded = padSilence(pcm)
  const start = performance.now()
  const { features, feature_lengths } = await prepare.run({
    audio_signal: new ort.Tensor('float32', padded, [1, padded.length]),
    length: new ort.Tensor('int64', BigInt64Array.of(BigInt(padded.length)), [1]),
  })
  const { logits } = await listen.run({ audio_signal: features, length: feature_lengths })
  const listenSeconds = (performance.now() - start) / 1000
  const [, frames, classes] = logits.dims
  const data = logits.data as Float32Array
  writeFileSync(join(out, `${id}.f32.gz`), gzipSync(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)))
  index[id] = { frames, classes, clipSeconds: pcm.length / 16000, listenSeconds }
  console.log(id, frames, listenSeconds.toFixed(1))
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 1) + '\n')
