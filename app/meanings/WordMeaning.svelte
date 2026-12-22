<script lang="ts">
  import type { Word } from '../../content/types'
  import { nameOf } from '../lib/text'
  import Meaning from './Meaning.svelte'
  import { sourceOf } from './sources'

  let { word }: { word: Word } = $props()
  const english = $derived(nameOf(word)?.meaning ?? word.meaning ?? '')
</script>

{#if english}<Meaning source={sourceOf(word)} {english} />{/if}
