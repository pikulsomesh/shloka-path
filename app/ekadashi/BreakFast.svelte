<script lang="ts">
  import { isOver, writeWindow, type Ending } from './calendar'

  /** Set "dated" to give the day as well as the times, and "now" to say which times have passed. */
  let { endings, dated = false, now }: { endings: Ending[]; dated?: boolean; now?: string } = $props()

  const names = { smarta: 'Smarta', vaishnava: 'Vaishnava' }
</script>

<p>
  {#each endings as ending, i (ending.tradition)}
    {#if i > 0}<br />{/if}{names[ending.tradition]}: {writeWindow(ending.window, dated)}{now && isOver(ending, now) ? ' (passed)' : ''}
  {/each}
</p>

<style>
  p { margin: 0.25rem 0; }
</style>
