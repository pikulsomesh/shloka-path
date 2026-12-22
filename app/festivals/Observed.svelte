<script lang="ts">
  import { isUnsettled, writeObserved, type Festival } from './festivals'

  let { festival, style = 'long' }: { festival: Festival; style?: 'long' | 'short' } = $props()
</script>

<p>
  {#each festival.days as observed, i (observed.by)}
    {#if i > 0}<br />{/if}{writeObserved(observed, style)}
  {/each}
</p>
{#if isUnsettled(festival)}<p class="quiet">The rule does not settle one day, so calendars may differ.</p>{/if}

<style>
  p { margin: 0.25rem 0; }
  .quiet { color: var(--muted); }
</style>
