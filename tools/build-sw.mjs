// Writes the service worker into a finished build: node tools/build-sw.mjs dist
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const LIMIT_MB = 15
const out = process.argv[2] ?? 'dist'

// Everything the app needs is saved at once. Audio is saved by choice, speech models are far too large, and the calendar to follow is read by calendar apps.
// Fonts and translations are saved when their script or language is chosen, and long books as they are opened. app/lib/script-fonts.ts uses the same ones.
const SCRIPT_FONTS = ['tiro-bangla', 'tiro-kannada', 'tiro-tamil', 'tiro-telugu', 'noto-serif-gujarati', 'noto-serif-oriya', 'gayathri']
const isScriptFont = (file) => file.endsWith('.woff2') && SCRIPT_FONTS.some((font) => file.startsWith(`assets/${font}-`))
const isTranslation = (file) => /^assets\/(meanings|labels)-[a-z]{2}-.*\.json$/.test(file)
const isBook = (file) => /^assets\/book-.*\.json$/.test(file)
// What a download is made with: typefaces that go inside the file, and the program that joins their letters. Saved on first use.
const isForFiles = (file) => /^assets\/(.*\.woff|harfbuzz-.*\.wasm)$/.test(file)
const leftOut = (file) => file === 'sw.js' || file.startsWith('audio/') || file.startsWith('calendar/') || (/\.(map|wasm|onnx)$/.test(file) && !isForFiles(file))

const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const files = {}
const chosen = {} // Saved by choice
let bytes = 0
const paths = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(out, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => !leftOut(file))
  .sort()
for (const path of paths) {
  const data = readFileSync(join(out, path))
  if (isScriptFont(path) || isTranslation(path) || isBook(path) || isForFiles(path)) {
    chosen[path] = sha256(data)
    continue
  }
  files[path] = sha256(data)
  bytes += data.length
}
if (!files['index.html']) throw new Error(`${out} has no index.html`)
if (Object.keys(chosen).filter(isScriptFont).length !== SCRIPT_FONTS.length) throw new Error('The build does not hold one font for each script')
if (bytes > LIMIT_MB * 1e6) {
  throw new Error(`Every visitor would download ${(bytes / 1e6).toFixed(1)} MB. Leave large files out in tools/build-sw.mjs.`)
}

const template = readFileSync(new URL('sw-template.js', import.meta.url), 'utf8')
const list = JSON.stringify(files, null, 2)
const chosenList = JSON.stringify(chosen, null, 2)
const version = sha256(template + list + chosenList).slice(0, 12)
writeFileSync(join(out, 'sw.js'), template.replace('__VERSION__', () => version).replace('__FILES__', () => list).replace('__CHOSEN__', () => chosenList))
console.log(`Service worker ${version} saves ${Object.keys(files).length} files, ${(bytes / 1e6).toFixed(1)} MB`)
