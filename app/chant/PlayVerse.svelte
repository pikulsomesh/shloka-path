<script lang="ts">
  import type { Verse } from '../../content/types'
  import { playerSession } from '../player/session.svelte'
  import { offerVoice } from '../device-voice/offer'
  import { couldBeMade, recordedVerse } from '../player/source'
  import PlayButton from './PlayButton.svelte'

  /** Plays one verse where it stands on Read, while its words light up. A verse with no recording asks whether this device should make one. */
  let { verse }: { verse: Verse } = $props()

  const { player } = playerSession()
  /** The page of a single verse has the full player already. */
  const item = $derived(location.hash.startsWith('#/verse') ? undefined : recordedVerse(verse.id))
  const could = $derived(location.hash.startsWith('#/verse') ? undefined : couldBeMade(verse.id))
  const label = $derived((item?.verse ?? could)?.label)
  const mine = $derived(player.active && player.item?.verse.id === verse.id)
  const playing = $derived(mine && player.state === 'playing')

  function tap() {
    if (mine) player.toggle()
    else if (item) player.start([item])
    else offerVoice(verse.id)
  }
</script>

{#if label}<PlayButton {label} {playing} onclick={tap} />{/if}
