export interface ModelFile {
  name: string
  /** Size in bytes, when known. A download of any other size is refused. */
  size?: number
  /** Fingerprint in lower-case hex, when known. */
  sha256?: string
}

export interface ModelFiles {
  revision: string
  /** Ends with a slash. */
  baseUrl: string
  preprocessor: ModelFile
  vocab: ModelFile
  model: ModelFile
}

const revision = 'd320b7aada7f844b2c78d4f6c935aba77d0327a0'

export const modelFiles: ModelFiles = {
  revision,
  baseUrl: `https://huggingface.co/gnumanth/sushrota-sanskrit-asr-onnx/resolve/${revision}/`,
  preprocessor: { name: 'preprocessor.onnx', size: 152_338 },
  vocab: { name: 'sanskrit_vocab.json' },
  model: {
    name: 'sushrota_sanskrit_ctc_int8.onnx',
    size: 187_484_189,
    sha256: '6a52c782ecbc3cfc389eac2832d069677c587b6693c2ca4e68ea7ad7d59f3e64',
  },
}

// The service worker clears out caches named "shloka-path-app-", so this name must stay different.
export const CACHE_PREFIX = 'shloka-path-speech-'

export const cacheName = (files: ModelFiles) => CACHE_PREFIX + files.revision
