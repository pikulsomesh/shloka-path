// Downloads every published clip from the audio release into dist/audio, after the site is built,
// so that they stay out of the service worker's list of files to save.
// Clips are named in content/audio/clips.json and content/audio/comparisons.json. With neither file it does nothing.
// In the release, audio/<name>.mp3 is stored as <name>.<first 8 characters of its sha256>.mp3,
// so remaking a clip never breaks a site built from an older list.
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const RELEASE = 'https://github.com/pikulsomesh/shloka-path/releases/download/audio-v1'

const hash = (data) => createHash('sha256').update(data).digest('hex')

async function list(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return {}
    throw error
  }
}

export function assets(clips, comparisons) {
  const all = [...(clips.clips ?? []), ...(comparisons.comparisons ?? []).flatMap((c) => c.options)]
  return all.map(({ src, sha256 }) => {
    if (!/^audio\/[a-z0-9-]+\.mp3$/.test(src)) throw new Error(`Unexpected clip path: ${src}`)
    if (!/^[0-9a-f]{64}$/.test(sha256)) throw new Error(`No checksum for ${src}`)
    const file = basename(src)
    return { file, sha256, url: `${RELEASE}/${file.replace(/\.mp3$/, `.${sha256.slice(0, 8)}.mp3`)}` }
  })
}

async function download({ file, sha256, url }, folder) {
  const target = join(folder, file)
  const saved = await readFile(target).catch(() => null)
  if (saved && hash(saved) === sha256) return
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`${response.status} for ${url}`)
      const data = Buffer.from(await response.arrayBuffer())
      if (hash(data) !== sha256) throw new Error(`Checksum differs for ${url}`)
      return await writeFile(target, data)
    } catch (error) {
      if (attempt === 4) throw error
      await new Promise((done) => setTimeout(done, 1000 * 2 ** attempt))
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = process.argv[2] ?? 'dist/audio'
  const queue = assets(await list('content/audio/clips.json'), await list('content/audio/comparisons.json'))
  const total = queue.length
  if (total) await mkdir(folder, { recursive: true })
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let next; (next = queue.pop()); ) await download(next, folder)
    }),
  )
  console.log(`${total} clips in ${folder}`)
}
