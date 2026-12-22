<script lang="ts">
  import type { Verse } from '../../content/types'
  import KeepButtons from './KeepButtons.svelte'
  import Note from './Note.svelte'

  let { verse, page = false }: { verse: Verse; page?: boolean } = $props()
</script>

{#if page}<KeepButtons id={verse.id} what="verse" />{:else}<Note id={verse.id} />{/if}
