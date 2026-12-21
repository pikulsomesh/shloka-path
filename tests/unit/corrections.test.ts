import { expect, test } from 'vitest'
import { applyCorrections, correctedIds, corrections, type Correction } from '../../tools/lib/corrections'

const fix = (from: string, to: string, id = '1'): Correction => ({
  source: 'shankara',
  id,
  from,
  to,
  kind: 'scan',
  reason: 'test',
})

test('applies every correction to the original text, in any order', () => {
  const list = [fix('Satras', 'Sūtras'), fix('41 Or', 'Or')]
  expect(applyCorrections('shankara', '1', '41 Or the Satras', list)).toBe('Or the Sūtras')
})

test('leaves other entries alone', () => {
  const list = [fix('a', 'b')]
  expect(applyCorrections('shankara', '2', 'a  a', list)).toBe('a  a')
  expect(applyCorrections('vyakhya', '1', 'a', list)).toBe('a')
})

test('fills an entry that has no text in the source', () => {
  const list = [fix('', 'Moved here.')]
  expect(applyCorrections('shankara', '1', undefined, list)).toBe('Moved here.')
  expect(() => applyCorrections('shankara', '1', 'Already here.', list)).toThrow()
})

test('refuses a correction that does not fit exactly once', () => {
  expect(() => applyCorrections('shankara', '1', 'other', [fix('a', 'b')])).toThrow('exactly once')
  expect(() => applyCorrections('shankara', '1', 'a a', [fix('a', 'b')])).toThrow('exactly once')
  expect(() => applyCorrections('shankara', '1', 'aaa', [fix('aa', 'b')])).toThrow('exactly once')
})

test('refuses corrections that overlap', () => {
  const list = [fix('ab', 'x'), fix('bc', 'y')]
  expect(() => applyCorrections('shankara', '1', 'abc', list)).toThrow('overlap')
})

test('the list of corrections is complete and well formed', () => {
  const seen = new Set<string>()
  for (const c of corrections) {
    const label = `${c.source} ${c.id}: ${c.from}`
    expect(['shankara', 'vyakhya', 'stotram', 'meaning'], label).toContain(c.source)
    expect(['scan', 'accent', 'mark', 'stray', 'moved'], label).toContain(c.kind)
    expect(c.id, label).toMatch(c.source === 'stotram' ? /^13\.135\.\d+$/ : /^([1-9]\d{0,2}|1000)$/)
    expect(c.to, label).not.toBe(c.from)
    expect(c.reason, label).not.toBe('')
    expect(seen.has(label), label).toBe(false)
    seen.add(label)
  }
  expect(correctedIds('stotram')).toContain('13.135.9')
})
