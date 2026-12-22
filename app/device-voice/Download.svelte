<script lang="ts">
  import '../progress/buttons.css'
  import { deviceVoice } from './device-voice.svelte'
  import { megabytes, troubleText } from './words'

  /** The download as it goes, with a way to stop it. It shows nothing at other times, except what went wrong. */
  const all = $derived(deviceVoice.bytes)
</script>

{#if deviceVoice.state === 'downloading'}
  <progress max={all} value={deviceVoice.received} aria-label="Downloading the voice"></progress>
  {#if deviceVoice.received >= all}
    <p>Starting the voice…</p>
  {:else}
    <p>{megabytes(deviceVoice.received)} of {megabytes(all)} MB. Keep the app open.</p>
  {/if}
  <button type="button" class="progress-button" onclick={() => deviceVoice.cancelDownload()}>Cancel</button>
{/if}
<p role="alert">{deviceVoice.trouble ? troubleText(deviceVoice.trouble) : ''}</p>

<style>
  progress { display: block; width: 100%; max-width: 40rem; accent-color: var(--accent); }
  p:empty { margin: 0; }
</style>
