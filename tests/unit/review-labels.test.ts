import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { labels } from '../../app/review/model'
import { loadContent } from '../../tools/review/content'

test('no verse says approved without a recorded answer that matches it', () => {
  const { content, record } = loadContent(resolve(import.meta.dirname, '../..'))
  const earned = labels(content, record)
  const unearned = content.verses.flatMap(({ id, review }) =>
    (['breaks', 'audio'] as const).filter((part) => review?.[part] === 'approved' && earned.get(id)![part] !== 'approved').map((part) => `${id}: ${part}`),
  )
  expect(unearned, 'Run node tools/review/apply.ts --labels').toEqual([])
})
