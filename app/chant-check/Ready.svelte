<script lang="ts">
  import '../progress/buttons.css'
  import { t } from '../lib/labels'
  import { DOWNLOAD_MB, ear } from './ear.svelte'
  import { fitText } from './words'

  /** Everything between opening the page and the first recording. */
  const advice = $derived(fitText(ear.fit.reason))
</script>

<section aria-label="Getting ready to listen">
  {#if ear.state === 'getting'}
    <progress max="1" value={ear.fraction} aria-label="Downloading"></progress>
    <p>{Math.round(ear.fraction * DOWNLOAD_MB)} of {DOWNLOAD_MB} MB. Keep the app open.</p>
    <button type="button" class="progress-button" onclick={() => ear.stop()}>Cancel</button>
  {:else if ear.state === 'starting'}
    <p role="status">Getting ready to listen…</p>
  {:else if ear.saved !== undefined}
    {#if ear.trouble}<p role="alert">{t(ear.trouble)}</p>{/if}
    {#if ear.fit.level === 'no'}
      <p>{advice}</p>
      <button type="button" class="progress-button" onclick={() => ear.start()}>Try again</button>
    {:else if ear.saved}
      <button type="button" class="progress-button main" onclick={() => ear.start()}>Start listening</button>
    {:else}
      <p>To listen to you, the app needs one download of about {DOWNLOAD_MB} MB. Wi-Fi is best. After that it works without a connection.</p>
      {#if advice}<p>{advice}</p>{/if}
      <button type="button" class="progress-button main" onclick={() => ear.start()}>Download</button>
    {/if}
  {/if}
</section>

<style>
  section { min-height: 6rem; margin: 1.25rem 0; }
  progress { display: block; width: 100%; max-width: 40rem; accent-color: var(--accent); }
</style>
