import type { Check } from '../lib/model-download.ts'

export interface VoiceFile extends Check {
  name: string
  size: number
}

/** "gpu" is for computers whose browser can use the graphics chip. "cpu" is for everything else. */
export type Backend = 'gpu' | 'cpu'

export interface VoiceFiles {
  revision: string
  /** Ends with a slash. */
  baseUrl: string
  /** The reference recordings and their list. */
  bank: VoiceFile
  list: VoiceFile
  /** Reads the text, draws the sound step by step, and turns the picture into sound. */
  reader: VoiceFile
  painter: VoiceFile
  singer: VoiceFile
}

const bank = { name: 'baked_bank.bin', size: 2_973_800, sha256: 'c2fb846b5f3691a8d64be75ec49032776d0538360d7bcc74c9a9b0451471c182' }
const list = { name: 'baked_bank.json', size: 62_386, sha256: '7234abf8fbb77640d539bbf11e5de559bad60be29016c9a3a3ddeff76775fdd3' }
const singer = { name: 'vagdhenu_vocos_q8.onnx', size: 58_357_660, sha256: 'd5791eb245783dd013303709022d796fc223039fc6d2740d0ffd4d4d4bdef879' }

const pinned = (repository: string, revision: string, reader: Omit<VoiceFile, 'name'>, painter: Omit<VoiceFile, 'name'>): VoiceFiles => ({
  revision,
  baseUrl: `https://huggingface.co/${repository}/resolve/${revision}/`,
  bank,
  list,
  reader: { name: 'vagdhenu_cond_q8.onnx', ...reader },
  painter: { name: 'vagdhenu_dit_step_q8.onnx', ...painter },
  singer,
})

export const voiceFiles: Record<Backend, VoiceFiles> = {
  gpu: pinned(
    'gnumanth/sanskrit-tts-onnx',
    '6e598876f701de182df8e0f598fe69d5323c7630',
    { size: 35_147_083, sha256: '36531a9671088a2cf8183b980e51aa04900598ad326b20c6de9a64778d1f2670' },
    { size: 200_942_735, sha256: '766bc857bcc92fbba6bb8141e7b975551d2093213ef575ce4d6cbdf01b5c5315' },
  ),
  cpu: pinned(
    'gnumanth/sanskrit-tts-wasm',
    'e578740e11a8c3a1d78d26fb02a680d19f2ce845',
    { size: 20_707_077, sha256: '32dbfc1ee52a406a6f409427eecd3b2899792913cffdb41152a8095ba3a60b4d' },
    { size: 213_952_764, sha256: '88237aed317056875f3f99ac2a397199ab3625e968b59cefbd51acd48775b59f' },
  ),
}

/** Sizes of the runtime in the installed onnxruntime-web, for showing progress. They need not be exact. */
const RUNTIME: Record<Backend, number> = { gpu: 17_900_000, cpu: 14_800_000 }

export const filesOf = ({ bank, list, reader, painter, singer }: VoiceFiles): VoiceFile[] => [list, bank, singer, reader, painter]
export const bytesOf = (files: VoiceFiles, backend: Backend): number => filesOf(files).reduce((sum, { size }) => sum + size, RUNTIME[backend])

export const CACHE_PREFIX = 'shloka-path-voice-'
export const cacheName = (files: VoiceFiles, backend: Backend) => `${CACHE_PREFIX}${backend}-${files.revision}`
