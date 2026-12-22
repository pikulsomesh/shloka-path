import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('has no two files, or two imports, that only capitals tell apart, because Windows and Macs mix them up', () => {
  const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).trim().split('\n')
  // `./sync.svelte` may mean sync.svelte.ts, so a script's own ending does not count as a difference.
  const names = [...new Set(files.flatMap((file) => [file, file.replace(/\.(ts|js)$/, '')]))]
  const seen = new Map<string, string>()
  const clashes: string[][] = []
  for (const name of names) {
    const other = seen.get(name.toLowerCase())
    if (other) clashes.push([other, name])
    else seen.set(name.toLowerCase(), name)
  }
  expect(clashes).toEqual([])
})
