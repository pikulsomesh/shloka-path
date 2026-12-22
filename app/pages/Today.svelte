<script lang="ts">
  import type { OfflineState } from '../lib/offline'
  import { inOrder, todayPanels } from '../lib/plugins'
  import { t } from '../lib/labels'
  import LanguageOffer from '../meanings/LanguageOffer.svelte'
  import Opening from './Opening.svelte'
  import Ways from './Ways.svelte'

  let { offline }: { offline: OfflineState } = $props()

  // labels
  const messages: Record<OfflineState, string> = {
    preparing: 'Saving the app on this device…',
    ready: 'Saved on this device, so it opens without a connection.',
    unsupported: 'This browser cannot save the app for offline use.',
    failed: 'The app could not be saved for offline use. Reload the page to try again.',
  }
</script>

<h1>Home</h1>
<LanguageOffer />
<Opening />
<Ways />
{#each inOrder(todayPanels) as { component: Panel }, i (i)}
  <Panel />
{/each}
<p class="offline" data-offline={offline} role="status">{t(messages[offline])}</p>

<style>
  .offline { color: var(--muted); margin-top: 2rem; }
</style>
