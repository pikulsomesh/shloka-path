import { expect, test } from 'vitest'
import { assets } from '../../tools/audio/fetch.mjs'

const sha256 = 'ab12cd34'.padEnd(64, '0')

test('finds clips and comparison pieces in the release by name and checksum', () => {
  const found = assets(
    { clips: [{ src: 'audio/vsn-names-1-1.mp3', sha256 }] },
    { comparisons: [{ options: [{ src: 'audio/piece-001-ninada.mp3', sha256 }] }] },
  )
  expect(found.map((f: { url: string }) => f.url.split('/').pop())).toEqual([
    'vsn-names-1-1.ab12cd34.mp3',
    'piece-001-ninada.ab12cd34.mp3',
  ])
})

test('does nothing when there are no lists', () => {
  expect(assets({}, {})).toEqual([])
})

test('refuses a path outside the audio folder or a missing checksum', () => {
  expect(() => assets({ clips: [{ src: '../x.mp3', sha256 }] }, {})).toThrow('Unexpected clip path')
  expect(() => assets({ clips: [{ src: 'audio/x.mp3' }] }, {})).toThrow('No checksum')
})
