<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import type { Source } from './sources'
  import { translate } from './translations.svelte'

  /** Shows a meaning in the chosen language, or in English where there is no translation of it. */
  let { source, english }: { source: Source; english: string } = $props()
  const text = $derived(translate(source, english))
</script>

{#if text}<span class="translated" lang={settings.meanings}>{text}</span>{:else}<span lang="en">{english}</span>{/if}

<style>
  .translated:lang(hi) { font-family: var(--deva); }
  .translated:lang(or) { font-family: 'Noto Serif Oriya', 'Oriya Sangam MN', var(--ui); }
  .translated:lang(bn) { font-family: 'Tiro Bangla', 'Kohinoor Bangla', var(--ui); }
  .translated:lang(gu) { font-family: 'Noto Serif Gujarati', 'Kohinoor Gujarati', var(--ui); }
  .translated:lang(kn) { font-family: 'Tiro Kannada', 'Noto Serif Kannada', var(--ui); }
  .translated:lang(ml) { font-family: 'Gayathri', 'Malayalam Sangam MN', var(--ui); }
  .translated:lang(ta) { font-family: 'Tiro Tamil', 'Tamil Sangam MN', var(--ui); }
  .translated:lang(te) { font-family: 'Tiro Telugu', 'Kohinoor Telugu', var(--ui); }
</style>
