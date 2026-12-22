<script lang="ts">
  import { onMount } from 'svelte'
  import '../progress/buttons.css'
  import Choice from '../lib/Choice.svelte'
  import { sharedPlayer } from '../player/player.svelte'
  import { deviceVoice } from './device-voice.svelte'
  import Download from './Download.svelte'
  import type { Way } from './engine'
  import { megabytes, paceText } from './words'

  let asking = $state(false)
  const pace = $derived(paceText(deviceVoice.pace))

  onMount(() => void deviceVoice.count())

  const ways: { value: Way; label: string }[] = [
    { value: 'full', label: 'Best sound' },
    { value: 'short', label: 'Quicker' },
  ]

  function choose(way: Way) {
    sharedPlayer().stop()
    deviceVoice.choose(way)
  }

  async function remove() {
    asking = false
    sharedPlayer().stop()
    await deviceVoice.remove()
  }
</script>

<section aria-labelledby="device-voice">
  <h2 id="device-voice">Computer voice on this device</h2>
  {#if !deviceVoice.possible}
    <p>Recorded chanting plays here. The voice that chants everything else needs a recent computer or Android phone with Chrome or Edge.</p>
  {:else if deviceVoice.on}
    <p>On. It chants every Sanskrit verse that has no recording, without a connection. Nothing you listen to is sent anywhere.</p>
    <Choice label="How it is made" options={ways} bind:value={() => deviceVoice.way, choose} />
    <p class="quiet">Quicker takes about a third of the time, and the chanting may sound a little different.</p>
    {#if pace}<p>{pace}</p>{/if}
    <Download />
    <p>The voice takes up {megabytes(deviceVoice.bytes)} MB, and the chanting it has made {megabytes(deviceVoice.kept)} MB.</p>
    {#if asking}
      <p>Delete the voice and the chanting it has made? To use it again you would have to download it again.</p>
      <div class="actions">
        <button type="button" class="progress-button" onclick={() => (asking = false)}>Keep it</button>
        <button type="button" class="progress-button" onclick={remove}>Delete it</button>
      </div>
    {:else}
      <button type="button" class="progress-button" onclick={() => (asking = true)}>Remove the voice</button>
    {/if}
  {:else}
    <p>
      Recorded chanting always plays first. For Sanskrit verses that have none, this device can make the chanting itself. That needs one
      download of about {megabytes(deviceVoice.bytes)} MB, best on Wi-Fi.
    </p>
    <Download />
    {#if deviceVoice.state !== 'downloading'}
      <button type="button" class="progress-button" onclick={() => deviceVoice.download()}>Download the voice</button>
    {/if}
  {/if}
</section>

<style>
  .quiet { color: var(--muted); }
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
</style>
