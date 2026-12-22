<script lang="ts">
  import { currentDay } from '../ekadashi/today.svelte'
  import { about } from './about'
  import { upcomingFestivals, whenFestival } from './festivals'
  import Observed from './Observed.svelte'
  import ToRead from './ToRead.svelte'

  /** Nothing follows this page's address. */
  let {}: { rest: string[] } = $props()

  const day = currentDay()
  /** The next time each festival comes, soonest first. */
  const next = $derived(
    upcomingFestivals(day.value).filter((festival, i, list) => list.findIndex(({ id }) => id === festival.id) === i),
  )
</script>

<h1>Festival days</h1>
<p>Dates are for Dallas. If your temple or family keeps another day, follow them.</p>

{#each next as festival (festival.id)}
  <section class="card" aria-labelledby={festival.id}>
    <h2 id={festival.id}>{about[festival.id].title}</h2>
    <p class="when">This {whenFestival(festival, day.value)}.</p>
    <Observed {festival} style="short" />
    <p>{about[festival.id].marks}</p>
    {#if about[festival.id].differs}<p class="quiet">{about[festival.id].differs}</p>{/if}
    <h3>To read</h3>
    <ToRead id={festival.id} />
  </section>
{:else}
  <p>The dates in this copy of the app have run out. Update the app to get more.</p>
{/each}

<details>
  <summary>How these days are found</summary>
  <p>
    They are calculated from the positions of the sun and moon, and agree with a Dallas calendar for 2026 and with the
    ISKCON Houston calendars for 2025 to 2027. Smarta days go by the lunar day at midday, sunset or midnight, depending
    on the festival. Vaishnava days go by the lunar day at sunrise.
  </p>
  <p>The descriptions and the choice of readings were written by Claude and are not checked by a person yet.</p>
  <p><a href="https://github.com/pikulsomesh/shloka-path/blob/main/docs/festivals.md">The rules, and what is uncertain</a></p>
</details>

<style>
  .quiet { color: var(--muted); }
  .when { margin: 0.25rem 0; font-weight: 600; }
  h3 { margin: 0.75rem 0 0; font-size: 1.1rem; }
  section { margin: 1rem 0; }
  summary { line-height: 2.75rem; cursor: pointer; color: var(--accent); }
</style>
