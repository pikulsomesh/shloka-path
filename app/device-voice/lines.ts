import type { PlayerItem, PlayerLine } from '../player/catalog'
import { countSyllables } from '../lib/sanskrit'
import { deviceVoice } from './device-voice.svelte'
import { melodyOf } from './engine'

const made = new WeakMap<PlayerItem, PlayerItem>()

/** The verse with every line that has no clip made on this device. Only Sanskrit, because the voice reads no other language rightly. */
export function inDeviceVoice(item: PlayerItem): PlayerItem {
  const { verse } = item
  const recorded = new Map(item.lines.filter(({ source }) => source.kind === 'clip').map((line) => [line.line, line]))
  if (!deviceVoice.on || !verse.text.sanskrit || recorded.size === verse.lines.length) return item
  const known = made.get(item)
  if (known) return known
  const printed = verse.lines.map((line) => line.printed)
  const whole: PlayerItem = { verse, lines: printed.map((_, line) => recorded.get(line) ?? madeLine(printed, line, verse.metre)) }
  made.set(item, whole)
  return whole
}

export function madeLine(verse: string[], line: number, metre?: string): PlayerLine {
  const printed = verse[line]!
  const melody = melodyOf(printed, metre, verse)
  return {
    line,
    source: {
      kind: 'made',
      seconds: 0.3 + countSyllables(printed) * 0.28,
      load: () => deviceVoice.make(printed, melody),
      cancel: () => deviceVoice.cancel(printed, melody),
    },
  }
}

export const isMade = (item: PlayerItem | undefined): boolean => !!item?.lines.some(({ source }) => source.kind === 'made')
