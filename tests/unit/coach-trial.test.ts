import { expect, test } from 'vitest'
import { buildTasks, slipsIn, summarise, type TakeResult } from '../../app/coach/trial.ts'
import type { Verdict } from '../../app/coach/types.ts'
import part from '../../content/texts/vsn/20-names-001-010.json'

const tasks = buildTasks(part.verses)

test('has 10 shlokas said well and 10 with a mistake in every half', () => {
  expect(tasks).toHaveLength(40)
  expect(new Set(tasks.map((task) => task.id)).size).toBe(40)
  for (const task of tasks) {
    expect(task.slips.length, task.id).toBeGreaterThanOrEqual(task.set === 'good' ? 0 : 1)
    expect(task.slips.length, task.id).toBeLessThanOrEqual(task.set === 'good' ? 0 : 2)
    expect((task.before + (task.change?.printed ?? '') + task.after).replaceAll('-', '')).toBe(task.printed)
  }
})

test('knows which syllables a mistake touches', () => {
  expect(slipsIn('viśvaṃ viṣṇuḥ', 'viśvaṃ viṣṇuḥ')).toEqual([])
  expect(slipsIn('viśvaṃ viṣṇuḥ', 'viśvaṃ viṣṇu')).toEqual([3])
})

const take = (verdicts: string, slips: number[], ms = 1000): TakeResult => ({
  result: {
    status: 'scored',
    extras: [],
    readings: [],
    syllables: [...verdicts].map((v) => ({ text: 'ka', heard: 'ka', margin: 0, verdict: ({ g: 'good', p: 'practise', u: 'unclear' } as Record<string, Verdict>)[v]! })),
  },
  slips,
  seconds: 5,
  ms,
  at: '',
})

test('counts wrong marks and caught mistakes separately', () => {
  const summary = summarise([take('gggu', []), take('ppgg', [0, 1], 4200), take('gpgu', [0, 3])])
  expect(summary.right).toEqual({ total: 8, practise: 1, unclear: 1 })
  expect(summary.mistakes).toEqual({ total: 3, practise: 1, unclear: 1 })
  expect(summary.slowest).toBe(4.2)
})
