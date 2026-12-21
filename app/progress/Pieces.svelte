<script lang="ts">
  import { show } from '../lib/settings.svelte'

  let { easy }: { easy: string } = $props()
</script>

{#each easy.split('-') as piece, index (index)}{#if index > 0}<i>-</i><wbr />{/if}{show(piece)}{/each}

<style>
  i { font-style: normal; font-weight: 700; color: var(--mark); padding: 0 0.06em; }
</style>
