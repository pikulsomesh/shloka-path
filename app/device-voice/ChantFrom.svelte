<script lang="ts">
  import { onMount } from 'svelte'
  import PlayButton from '../chant/PlayButton.svelte'
  import type { PlayerItem } from '../player/catalog'
  import { playerSession } from '../player/session.svelte'
  import { deviceVoice } from './device-voice.svelte'
  import { inDeviceVoice, isMade } from './lines'
  import { offerVoice, playLater } from './offer'
  import SoundNote from './SoundNote.svelte'

  /** Chants verses that are not in Listen, from this one to the last. For long books and pasted verses. */
  let { items, at }: { items: PlayerItem[]; at: number } = $props()

  const session = playerSession()
  const { player } = session
  const item = $derived(items[at]!)
  const verse = $derived(item.verse)
  const recorded = $derived(item.lines.length > 0)
  const mine = $derived(player.active && player.item?.verse.id === verse.id)
  const playing = $derived(mine && player.state === 'playing')
  const failed = $derived(player.state === 'failed' && player.item?.verse.id === verse.id)

  function play() {
    // Without the voice on this device only the recorded verses can be heard.
    const heard = items.slice(at).map(inDeviceVoice).filter(({ lines }) => lines.length > 0)
    const before = items.slice(0, at).map(inDeviceVoice).filter(({ lines }) => lines.length > 0)
    session.playHere([...before, ...heard], before.length)
  }

  function tap() {
    if (mine) player.toggle()
    else if (deviceVoice.on || recorded) play()
    else offerVoice(verse.id)
  }

  onMount(() => playLater(verse.id, play))
</script>

{#if deviceVoice.possible || recorded}
  <div>
    <PlayButton label={verse.label} {playing} onclick={tap} />
    {#if mine && player.loading && isMade(player.item)}<p role="status">Making the chanting</p>
    {:else if failed && !isMade(player.item)}<p role="alert">The sound could not be loaded. Check your connection.</p>
    {:else if failed}<p role="alert">The voice could not make this chanting. Please try again.</p>
    {:else if mine}<SoundNote item={player.item!} />{/if}
  </div>
{/if}

<style>
  div { display: flex; align-items: center; gap: 0.5rem; min-height: 2.75rem; }
  p { margin: 0; color: var(--muted); }
</style>
