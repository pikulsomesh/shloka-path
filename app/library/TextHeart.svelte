<script lang="ts">
  import type { Text } from '../lib/text'
  import BookHeart from './BookHeart.svelte'
  import { findBook } from './catalog'

  let { text }: { text: Text } = $props()
  const book = $derived(findBook(`text/${text.id}`))
</script>

{#if book}<p><BookHeart {book} worded /></p>{/if}
