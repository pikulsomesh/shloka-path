<script lang="ts">
  import { settings } from '../lib/settings.svelte'
  import type { Source } from './sources'
  import Translated from './Translated.svelte'
  import { translate } from './translations.svelte'

  /** Shows a meaning in the chosen language, or in English where there is no translation of it. */
  let { source, english }: { source: Source; english: string } = $props()
  const text = $derived(translate(source, english))
</script>

<Translated text={text ?? english} lang={text ? settings.meanings : 'en'} />
