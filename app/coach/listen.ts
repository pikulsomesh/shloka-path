// Adapted from Vākya, copyright (c) 2026 CharanNampally, MIT licence. Full text in LICENSE-vakya.txt.
import threadPath from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import runtimePath from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import type { FromWorker, ToWorker } from './listen.worker.ts'
import { cacheName, modelFiles, type ModelFiles } from './model-files.ts'
import type { ModelOutput } from './types.ts'

declare global {
  /** Set only by tests, to use a tiny model in place of the real one. */
  var speechTestModel: ModelFiles | undefined
}

type Answer = Extract<FromWorker, { type: 'ready' | 'heard' }>

interface Call {
  resolve(answer: Answer): void
  reject(error: Error): void
  onProgress?: (fraction: number) => void
}

const currentFiles = () => globalThis.speechTestModel ?? modelFiles
export const runtimeUrl = () => new URL(runtimePath, location.href).href

/** Runs the listening model on this device. No sound ever leaves it. */
export class Listener {
  vocab: string[] = []
  /** False if the model works now but could not be kept on this device, so the next visit downloads it again. */
  saved = false

  #worker?: Worker
  #loading?: Promise<void>
  #calls = new Map<number, Call>()
  #lastId = 0

  static async isSaved(files = currentFiles()): Promise<boolean> {
    try {
      const name = cacheName(files)
      if (!(await caches.has(name))) return false
      const cache = await caches.open(name)
      const urls = [files.preprocessor, files.vocab, files.model].map((file) => files.baseUrl + file.name)
      const found = await Promise.all([...urls, runtimeUrl()].map((url) => cache.match(url)))
      return found.every(Boolean)
    } catch {
      return false
    }
  }

  static async forget(files = currentFiles()): Promise<void> {
    // Some private windows have no storage, and then there is nothing to delete.
    if ('caches' in globalThis) await caches.delete(cacheName(files))
  }

  /** After a failure this can simply be called again. More than one thread needs an isolated page (see speed.ts). */
  load(onProgress: (fraction: number) => void, threads = 1): Promise<void> {
    this.#loading ??= this.#load(onProgress, threads).catch((error) => {
      // A fresh worker next time, because the runtime cannot restart after a failed start.
      this.#stop(error)
      throw error
    })
    return this.#loading
  }

  async listen(pcm: Float32Array): Promise<{ output: ModelOutput; ms: number }> {
    if (!this.vocab.length) throw new Error('The listening model is not ready yet.')
    const answer = await this.#call({ type: 'listen', pcm })
    if (answer.type !== 'heard') throw new Error('The listening model gave an unexpected answer.')
    return { output: answer.output, ms: answer.ms }
  }

  close(): void {
    this.#stop(new Error('The listening model was closed.'))
  }

  async #load(onProgress: (fraction: number) => void, threads: number) {
    const worker = new Worker(new URL('./listen.worker.ts', import.meta.url), { type: 'module' })
    this.#worker = worker
    worker.onmessage = ({ data }: MessageEvent<FromWorker>) => this.#receive(data)
    worker.onerror = (event) => {
      event.preventDefault()
      this.#stop(new Error('The listening model could not run on this device. Please try again.', { cause: event.message }))
    }
    const answer = await this.#call({ type: 'load', files: { ...currentFiles() }, runtimeUrl: runtimeUrl(), threadUrl: new URL(threadPath, location.href).href, threads }, onProgress)
    if (answer.type !== 'ready') throw new Error('The listening model gave an unexpected answer.')
    this.vocab = answer.vocab
    this.saved = answer.saved
  }

  #call(message: ToWorker, onProgress?: (fraction: number) => void): Promise<Answer> {
    return new Promise((resolve, reject) => {
      const id = ++this.#lastId
      this.#calls.set(id, { resolve, reject, onProgress })
      this.#worker?.postMessage({ id, ...message })
    })
  }

  #receive(message: FromWorker) {
    const call = this.#calls.get(message.id)
    if (!call) return
    if (message.type === 'progress') return call.onProgress?.(message.fraction)
    this.#calls.delete(message.id)
    if (message.type === 'failed') call.reject(new Error(message.message, { cause: message.detail }))
    else call.resolve(message)
  }

  #stop(reason: Error) {
    this.#worker?.terminate()
    this.#worker = undefined
    this.#loading = undefined
    this.vocab = []
    const calls = [...this.#calls.values()]
    this.#calls.clear()
    for (const call of calls) call.reject(reason)
  }
}
