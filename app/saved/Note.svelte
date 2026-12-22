<script lang="ts">
  import { saved } from './saved.svelte'

  let { id }: { id: string } = $props()
  const note = $derived(saved.all[id]?.note)
</script>

{#if note}<p><span>Your note</span>{note}</p>{/if}

<style>
  p { margin: 0.6rem 0 0; padding-left: 0.75rem; border-left: 3px solid var(--line); white-space: pre-wrap; overflow-wrap: anywhere; }
  span { display: block; color: var(--muted); font-size: 0.85rem; }
</style>
