<script lang="ts">
  import { t } from '../lib/labels'
  import { settings } from '../lib/settings.svelte'
  import { languages } from './languages'
  import type { Piece } from './sources'
  import { isLoaded, translate } from './translations.svelte'

  /** Stands below these meanings and says so when none of them is translated yet. */
  let { of }: { of: Piece[] } = $props()
  const translated = $derived(settings.meanings !== 'en' && of.some(([source, english]) => translate(source, english)))
</script>

{#if !translated && isLoaded() && of.length > 0}
  <p>Not translated into {t(languages[settings.meanings].name)} yet, so this is in English.</p>
{/if}

<style>
  p { margin: 0.35rem 0 0; font-size: 0.9rem; color: var(--muted); }
</style>
