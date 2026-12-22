<script module lang="ts">
  import type { Word } from '../../content/types'
  import { nameOf } from '../lib/text'
  import Meaning from './Meaning.svelte'
  import type { Source } from './translations.svelte'

  export const sourceOf = (word: Word): Source =>
    word.name ? { kind: 'names', text: 'vsn', key: String(word.name), field: 'meaning' } : { kind: 'words', form: word.form }
</script>

<script lang="ts">
  let { word }: { word: Word } = $props()
  const english = $derived(nameOf(word)?.meaning ?? word.meaning ?? '')
</script>

{#if english}<Meaning source={sourceOf(word)} {english} />{/if}
