// Writes the service worker into a finished build: node tools/build-sw.mjs dist
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const out = process.argv[2] ?? 'dist'
const files = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(out, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => file !== 'sw.js' && !file.endsWith('.map'))
  .sort()

const template = readFileSync(new URL('sw-template.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(template)
for (const file of files) hash.update(file).update(readFileSync(join(out, file)))
const version = hash.digest('hex').slice(0, 12)

writeFileSync(
  join(out, 'sw.js'),
  template.replace('__VERSION__', () => version).replace('__FILES__', () => JSON.stringify(files, null, 2)),
)
console.log(`Service worker ${version} saves ${files.length} files`)
