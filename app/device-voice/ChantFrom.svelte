<script lang="ts">
  import { onMount } from 'svelte'
  import PlayButton from '../chant/PlayButton.svelte'
  import type { PlayerVerse } from '../player/catalog'
  import { playerSession } from '../player/session.svelte'
  import { deviceVoice } from './device-voice.svelte'
  import { inDeviceVoice } from './lines'
  import { offerVoice, playLater } from './offer'
  import SoundNote from './SoundNote.svelte'

  /** Chants verses that have no recording, from this one to the last. For long books and pasted verses. */
  let { verses, at }: { verses: PlayerVerse[]; at: number } = $props()

  const session = playerSession()
  const { player } = session
  const verse = $derived(verses[at]!)
  const mine = $derived(player.active && player.item?.verse.id === verse.id)
  const playing = $derived(mine && player.state === 'playing')
  const failed = $derived(player.state === 'failed' && player.item?.verse.id === verse.id)

  const play = () => session.playHere(verses.map((each) => inDeviceVoice({ verse: each, lines: [] })), at)

  function tap() {
    if (mine) player.toggle()
    else if (deviceVoice.on) play()
    else offerVoice(verse.id)
  }

  onMount(() => playLater(verse.id, play))
</script>

{#if deviceVoice.possible}
  <div>
    <PlayButton label={verse.label} {playing} onclick={tap} />
    {#if mine && player.loading}<p role="status">Making the chanting</p>
    {:else if failed}<p role="alert">The voice could not make this chanting. Please try again.</p>
    {:else if mine}<SoundNote item={player.item!} />{/if}
  </div>
{/if}

<style>
  div { display: flex; align-items: center; gap: 0.5rem; min-height: 2.75rem; }
  p { margin: 0; color: var(--muted); }
</style>
