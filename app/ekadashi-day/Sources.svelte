<script lang="ts">
  import { t } from '../lib/labels'
  import type { Source } from './customs'

  let { from }: { from: Source[] } = $props()
</script>

<!-- A custom with no source is only a tip, and must not look like more. -->
<p>
  {#if from.length === 0}A tip from this app{:else}From {#each from as { label, href }, i (href)}{i > 0 ? '; ' : ''}<a class="within" {href} lang={t(label) === label ? 'en' : undefined}>{t(label)}</a>{/each}{/if}
</p>

<style>
  p { margin: 0.1rem 0 0; color: var(--muted); font-size: 0.875rem; }
  a { color: inherit; }
</style>
