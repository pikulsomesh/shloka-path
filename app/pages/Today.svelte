<script lang="ts">
  import { inOrder, todayPanels } from '../lib/plugins'
  import Opening from './Opening.svelte'
  import Ways from './Ways.svelte'
</script>

<h1>Home</h1>
<Opening />
<Ways />
{#each inOrder(todayPanels) as { component: Panel }, i (i)}
  <Panel />
{/each}
