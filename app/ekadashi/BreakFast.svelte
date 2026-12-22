<script lang="ts">
  import { writeWindow, type Ending } from './calendar'

  /** Set "dated" to give the day as well as the times. */
  let { endings, dated = false }: { endings: Ending[]; dated?: boolean } = $props()

  const names = { smarta: 'Smarta', vaishnava: 'Vaishnava' }
</script>

<p>
  {#each endings as { tradition, window }, i (tradition)}
    {#if i > 0}<br />{/if}{names[tradition]}: {writeWindow(window, dated)}
  {/each}
</p>

<style>
  p { margin: 0.25rem 0; }
</style>
