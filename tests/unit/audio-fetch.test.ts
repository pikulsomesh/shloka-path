import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { place, wanted } from '../../tools/audio/fetch.mjs'

const hash = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
const sha256 = hash('sound')

function zipped() {
  const folder = mkdtempSync(join(tmpdir(), 'clips-test-'))
  writeFileSync(join(folder, 'vsn-names-1-1.mp3'), 'sound')
  writeFileSync(join(folder, 'index.json'), '{}')
  execFileSync('zip', ['-q', 'clips-1.zip', 'vsn-names-1-1.mp3', 'index.json'], { cwd: folder })
  return readFileSync(join(folder, 'clips-1.zip'))
}

test('lists chanting clips and comparison pieces', () => {
  const found = wanted(
    { clips: [{ src: 'audio/vsn-names-1-1.mp3', sha256 }] },
    { comparisons: [{ options: [{ src: 'audio/piece-001-ninada.mp3', sha256 }] }] },
  )
  expect(found.map((f) => f.file)).toEqual(['vsn-names-1-1.mp3', 'piece-001-ninada.mp3'])
  expect(wanted({}, {})).toEqual([])
})

test('refuses a path outside the audio folder or a missing checksum', () => {
  expect(() => wanted({ clips: [{ src: '../x.mp3', sha256 }] }, {})).toThrow('Unexpected clip path')
  expect(() => wanted({ clips: [{ src: 'audio/x.mp3' }] }, {})).toThrow('No checksum')
})

test('unpacks only the clips, and stops when anything was altered', async () => {
  const zip = zipped()
  const files = [{ name: 'clips-1.zip', sha256: hash(zip) }]
  const clips = [{ file: 'vsn-names-1-1.mp3', sha256 }]
  const folder = mkdtempSync(join(tmpdir(), 'audio-test-'))
  await place(files, clips, folder, async () => zip)
  expect(readdirSync(folder)).toEqual(['vsn-names-1-1.mp3'])
  await expect(place(files, clips, folder, async () => Buffer.from('other'))).rejects.toThrow('Checksum differs for clips-1.zip')
  await expect(place(files, [{ file: 'vsn-names-1-1.mp3', sha256: hash('x') }], folder, async () => zip)).rejects.toThrow('Checksum differs')
})
