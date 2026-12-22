import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

// The job runs this file with Node alone, which needs the .ts ending on every import. Vitest does not, so the other
// tests cannot notice when one is missing in a shared file.
test('the drafting tool starts in plain Node and drafts the template', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const run = spawnSync('node', ['tools/newtext/cli.ts', 'texts/_template.txt', '--dry-run', '--id', 'template'], { cwd: root, encoding: 'utf8' })
  expect(run.stderr).not.toContain('Error')
  expect(run.stdout).toContain('Verses: 1.')
  expect(run.status).toBe(0)
})
