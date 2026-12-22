// Runs the browser's listening model over the trial clips and saves its raw output,
// so that a change to the scoring can be measured again without repeating the slow part.
// Usage: node tools/speech-trial/listen.ts <folder of clips> <output folder>
// Needs ffmpeg and onnxruntime-web, the same engine that the app uses.

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, parse } from 'node:path'
import { gzipSync } from 'node:zlib'
import * as ort from 'onnxruntime-web'
import { padSilence } from '../../app/coach/audio.ts'
import { modelFiles } from '../../app/coach/model-files.ts'
import type { ModelFile } from '../../app/coach/model-files.ts'

const [clips, out] = process.argv.slice(2)
ort.env.wasm.numThreads = 1

async function download({ name, sha256 }: ModelFile) {
  const response = await fetch(modelFiles.baseUrl + name)
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (sha256 && createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error(`${name} is damaged`)
  return bytes
}

const prepare = await ort.InferenceSession.create(await download(modelFiles.preprocessor))
const listen = await ort.InferenceSession.create(await download(modelFiles.model))
const names: Record<string, string> = JSON.parse(new TextDecoder().decode(await download(modelFiles.vocab)))
const vocab = Array.from({ length: Object.keys(names).length }, (_, i) => names[i])
if (vocab.length !== 257 || vocab.includes(undefined as never)) throw new Error('Unexpected vocabulary')

// Steps of 1/256 are far finer than any difference that the scoring looks at, and halve the size.
const STEP = 256

mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'vocab.json'), JSON.stringify(vocab))
const index: Record<string, { frames: number; classes: number; step: number; clipSeconds: number; listenSeconds: number }> = {}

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
  const small = Int16Array.from(logits.data as Float32Array, (x) => {
    const n = Math.round(x * STEP)
    if (Math.abs(n) > 32767) throw new Error(`${id} has a value out of range: ${x}`)
    return n
  })
  writeFileSync(join(out, `${id}.i16.gz`), gzipSync(new Uint8Array(small.buffer)))
  index[id] = { frames, classes, step: STEP, clipSeconds: pcm.length / 16000, listenSeconds }
  console.log(id, frames, listenSeconds.toFixed(1))
}
writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 1) + '\n')
