<script lang="ts">
  import { currentDay } from '../ekadashi/today.svelte'
  import { about } from './about'
  import { festivalsNear, whenFestival } from './festivals'
  import Observed from './Observed.svelte'
  import ToRead from './ToRead.svelte'
  import { t } from '../lib/labels'

  const day = currentDay()
  const near = $derived(festivalsNear(day.value))
</script>

<!-- One card, even when two festivals share a day. -->
{#if near.length > 0}
  <section class="card" aria-label="Festival days">
    {#each near as festival (festival.id)}
      <h2>{about[festival.id].title} {whenFestival(festival, day.value)}</h2>
      {#if festival.days.length > 1 || festival.days[0]!.on.length > 1}<Observed {festival} />{/if}
      <p>{t(about[festival.id].marks)}</p>
      <ToRead id={festival.id} />
    {/each}
    <p><a class="go" href="#/festivals">All festival days</a></p>
  </section>
{/if}
