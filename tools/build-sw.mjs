// Writes the service worker into a finished build: node tools/build-sw.mjs dist
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const LIMIT_MB = 15
const out = process.argv[2] ?? 'dist'

// Everything the app needs is saved at once. Audio is saved by choice, and speech models are far too large.
const leftOut = (file) => file === 'sw.js' || file.startsWith('audio/') || /\.(map|wasm|onnx)$/.test(file)

const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const files = {}
let bytes = 0
const paths = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(out, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => !leftOut(file))
  .sort()
for (const path of paths) {
  const data = readFileSync(join(out, path))
  files[path] = sha256(data)
  bytes += data.length
}
if (!files['index.html']) throw new Error(`${out} has no index.html`)
if (bytes > LIMIT_MB * 1e6) {
  throw new Error(`Every visitor would download ${(bytes / 1e6).toFixed(1)} MB. Leave large files out in tools/build-sw.mjs.`)
}

const template = readFileSync(new URL('sw-template.js', import.meta.url), 'utf8')
const list = JSON.stringify(files, null, 2)
const version = sha256(template + list).slice(0, 12)
writeFileSync(join(out, 'sw.js'), template.replace('__VERSION__', () => version).replace('__FILES__', () => list))
console.log(`Service worker ${version} saves ${paths.length} files, ${(bytes / 1e6).toFixed(1)} MB`)
