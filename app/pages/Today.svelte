<script lang="ts">
  import type { OfflineState } from '../lib/offline'

  let { offline }: { offline: OfflineState } = $props()

  const messages: Record<OfflineState, string> = {
    preparing: 'Saving the app on this device…',
    ready: 'Saved on this device. It opens without a connection.',
    unsupported: 'This browser cannot save the app for offline use.',
    failed: 'The app could not be saved for offline use. Reload the page to try again.',
  }
</script>

<h1>Learn to recite the Viṣṇu Sahasranāma</h1>
<p>The reader is being built. The first ten verses come next, each shown as printed, split into pieces that are easy to say, and by meaning.</p>
<p><a href="#/status">See what is live and what is next</a></p>
<p class="offline" data-offline={offline} role="status">{messages[offline]}</p>

<style>
  .offline { color: var(--muted); margin-top: 2rem; }
</style>
