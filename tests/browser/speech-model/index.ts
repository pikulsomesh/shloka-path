// A tiny stand-in for the listening model. make.py explains how it turns sound into tokens.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { ModelFile, ModelFiles } from '../../../app/coach/model-files.ts'

export const folder = fileURLToPath(new URL('.', import.meta.url))
export const vocab: string[] = JSON.parse(readFileSync(`${folder}sanskrit_vocab.json`, 'utf8'))

const BLOCK = 640
const QUIET = Array<number>(5).fill(0)

function describe(name: string): ModelFile {
  const bytes = readFileSync(folder + name)
  return { name, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
}

/** For globalThis.speechTestModel. The test must serve the files in `folder` at `baseUrl`. */
export function testModel(baseUrl = 'https://speech-model.test/', revision = 'test'): ModelFiles {
  return {
    revision,
    baseUrl,
    preprocessor: describe('preprocessor.onnx'),
    vocab: describe('sanskrit_vocab.json'),
    model: describe('model.onnx'),
  }
}

/** 16 kHz sound in which the stand-in model hears exactly these tokens, with a blank after each one. */
export function speak(tokens: string[]): Float32Array {
  const ids = tokens.flatMap((token) => {
    const id = vocab.indexOf(token)
    if (id < 1) throw new Error(`"${token}" is not in the test vocabulary`)
    return [id, 0]
  })
  const blocks = [...QUIET, ...ids, ...QUIET]
  return Float32Array.from({ length: blocks.length * BLOCK }, (_, index) => blocks[Math.floor(index / BLOCK)] / 1000)
}
