// Puts the published clips into dist/audio, after the site is built, so that they stay out of the
// service worker's list of files to save.
// The clips are in one zip in the audio-v1 release. content/audio/release.json names it with its checksum.
// Without that file there is no audio yet, and this does nothing.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const RELEASE = 'https://github.com/pikulsomesh/shloka-path/releases/download/audio-v1'

const hash = (data) => createHash('sha256').update(data).digest('hex')

async function read(path, otherwise) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return otherwise
    throw error
  }
}

/** Every clip the app may ask for, with the checksum it must have. */
export function wanted(clips, words) {
  const all = [...(clips.clips ?? []), ...(words.words ?? [])]
  return all.map(({ src, sha256 }) => {
    if (!/^audio\/[a-z0-9-]+\.mp3$/.test(src)) throw new Error(`Unexpected clip path: ${src}`)
    if (!/^[0-9a-f]{64}$/.test(sha256)) throw new Error(`No checksum for ${src}`)
    return { file: basename(src), sha256 }
  })
}

async function download(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${response.status} for ${url}`)
      return Buffer.from(await response.arrayBuffer())
    } catch (error) {
      if (attempt === 4) throw error
      await new Promise((done) => setTimeout(done, 1000 * 2 ** attempt))
    }
  }
}

export async function place(files, clips, folder, get = download) {
  await mkdir(folder, { recursive: true })
  for (const { name, sha256 } of files) {
    if (!/^[a-z0-9-]+\.zip$/.test(name)) throw new Error(`Unexpected file name: ${name}`)
    const data = await get(`${RELEASE}/${name}`)
    if (hash(data) !== sha256) throw new Error(`Checksum differs for ${name}`)
    const zip = join(await mkdtemp(join(tmpdir(), 'clips-')), name)
    await writeFile(zip, data)
    // Windows has no unzip, but its own tar opens zip files too.
    if (process.platform === 'win32') execFileSync(join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', zip, '-C', folder, '*.mp3'])
    else execFileSync('unzip', ['-qo', zip, '*.mp3', '-d', folder])
  }
  for (const { file, sha256 } of clips) {
    if (hash(await readFile(join(folder, file))) !== sha256) throw new Error(`Checksum differs for ${file}`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { files } = await read('content/audio/release.json', { files: [] })
  if (files.length) {
    const clips = wanted(await read('content/audio/clips.json', {}), await read('content/audio/words.json', {}))
    await place(files, clips, process.argv[2] ?? 'dist/audio')
    console.log(`${clips.length} clips in place`)
  } else {
    console.log('No audio has been published yet')
  }
}
