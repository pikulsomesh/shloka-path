import { arrow, isFreeSpace } from '../lib/keys'
import type { Player } from './player.svelte'

/** Space plays and pauses, and the arrows change the verse, on the pages that are about the sound. */
export function playerKeys(event: KeyboardEvent, player: Player, start: () => void): void {
  if (isFreeSpace(event)) {
    if (player.active) player.toggle()
    else start()
  } else {
    const step = arrow(event)
    if (!step || !player.active) return
    if (step > 0) player.next()
    else player.previous()
  }
  event.preventDefault()
}
