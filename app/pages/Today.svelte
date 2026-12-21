<script lang="ts">
  import type { OfflineState } from '../lib/offline'
  import { todayPanels } from '../lib/plugins'

  let { offline }: { offline: OfflineState } = $props()

  const messages: Record<OfflineState, string> = {
    preparing: 'Saving the app on this device…',
    ready: 'Saved on this device. It opens without a connection.',
    unsupported: 'This browser cannot save the app for offline use.',
    failed: 'The app could not be saved for offline use. Reload the page to try again.',
  }
</script>

<h1>Learn to recite the Viṣṇu Sahasranāma</h1>
{#each todayPanels as { component: Panel }, i (i)}
  <Panel />
{/each}
<p>The first ten verses of the names are ready. <a href="#/read">Read them</a> as printed, split into pieces that are easy to say, or by meaning.</p>
<p>The rest of the text and the audio are on the way. <a href="#/status">See what is next</a>.</p>
<p class="offline" data-offline={offline} role="status">{messages[offline]}</p>

<style>
  .offline { color: var(--muted); margin-top: 2rem; }
</style>
