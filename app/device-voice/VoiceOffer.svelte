<script lang="ts">
  import { deviceVoice } from './device-voice.svelte'
  import Download from './Download.svelte'
  import { megabytes } from './words'

  /** Asks whether to download the voice, after a tap on something that has no chanting yet. */
  let { verse, play, onclose }: { verse: string; play: () => void; onclose: () => void } = $props()

  let dialog: HTMLDialogElement
  // As it was when the question came up, so that "Not now" does not change the words on its way out.
  const declined = deviceVoice.declined

  function open(node: HTMLDialogElement) {
    dialog = node
    node.showModal()
  }

  function refuse() {
    deviceVoice.decline()
    dialog.close()
  }
</script>

<!-- Another page has come up underneath, such as with the phone's Back button, and the question was about the one before. -->
<svelte:window onhashchange={() => dialog.close()} />

<dialog
  {@attach open}
  {onclose}
  aria-labelledby="voice-offer"
  onclick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
>
  <div class="body">
    <h2 id="voice-offer">Computer voice</h2>
    {#if deviceVoice.on}
      <p role="status">The voice is ready. It works without a connection from now on.</p>
      <div class="actions">
        {#if verse}
          <button type="button" class="progress-button main" onclick={() => { dialog.close(); play() }}>Play</button>
        {/if}
        <button type="button" class="progress-button" onclick={() => dialog.close()}>Close</button>
      </div>
    {:else if deviceVoice.state === 'downloading'}
      <Download />
    {:else if declined}
      <p>No chanting for this verse yet. You can turn on the computer voice in <a href="#/settings/sound" onclick={() => dialog.close()}>Settings</a>.</p>
      <button type="button" class="progress-button" onclick={() => dialog.close()}>Close</button>
    {:else}
      <p>
        There is no chanting for this verse yet. This device can make it with a computer voice. That needs one download of about
        {megabytes(deviceVoice.bytes)} MB, best on Wi-Fi.
      </p>
      <Download />
      <div class="actions">
        <button type="button" class="progress-button main" onclick={() => deviceVoice.download(verse)}>Download the voice</button>
        <button type="button" class="progress-button" onclick={refuse}>Not now</button>
      </div>
    {/if}
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 34rem;
    max-height: 80dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1rem 1rem 0 0;
    background: var(--raised);
    color: var(--ink);
    overflow: auto;
  }
  dialog::backdrop { background: rgb(24 14 8 / 0.55); }
  @media (min-width: 48rem) {
    dialog { margin: auto; border-radius: 1rem; }
  }
  .body { padding: 0 1.25rem max(1.25rem, env(safe-area-inset-bottom)); }
  .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
</style>
