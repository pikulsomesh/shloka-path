<script lang="ts">
  import { onArrival } from '../lib/local'
  import MoreLinks from '../lib/MoreLinks.svelte'
  import { findVerse } from '../lib/text'
  import BreakFast from './BreakFast.svelte'
  import { breaksOn, endingsOf, reasons, upcoming, whenIs } from './calendar'
  import Days from './Days.svelte'
  import { PLACE, savedPlace, savePlace } from './saved'
  import { currentDay } from './today.svelte'

  const day = currentDay()
  let shown = $state(6)
  const dates = $derived(upcoming(day.value))
  const next = $derived(dates[0])
  const endings = $derived(breaksOn(day.value))
  let placeId = $state(savedPlace())
  $effect(() => onArrival([PLACE], () => (placeId = savedPlace())))
  const place = $derived(findVerse(placeId ?? '')?.verse)
</script>

<h1>Ekadashi</h1>

{#if endings.length > 0}
  <h2>Break the fast today</h2>
  <BreakFast {endings} />
{/if}

{#if next}
  <h2>{next.name} Ekadashi is {whenIs(next, day.value)}</h2>
  <Days date={next} />
  {#if next.reason}<p class="quiet">{reasons[next.reason]}</p>{/if}
  {#if next.close}<p class="quiet">A few minutes decide this date, so other calendars may differ by a day.</p>{/if}
  <h3>When to break the fast</h3>
  <BreakFast endings={endingsOf(next)} dated />
{/if}

<p class="actions">
  {#if place}
    <a class="filled" href="#/ekadashi/read">Continue the full reading{place.section === 'names' ? ` from verse ${place.number}` : ''}</a>
    <a class="again" href="#/ekadashi/read" onclick={() => savePlace(null)}>Start from the beginning</a>
  {:else}
    <a class="filled" href="#/ekadashi/read">Start the full reading</a>
  {/if}
</p>
<p class="quiet">The whole Sahasranāma on one page. Your place is kept if you stop.</p>
<MoreLinks on="ekadashi" title="More for Ekadashi" />

<h2>Dates for Dallas</h2>
<p>
  These are calculated from the positions of the sun and moon, not copied from a calendar. If your temple gives another
  day or time, follow your temple.
</p>
<ul>
  {#each dates.slice(1, shown + 1) as date (date.smarta)}
    <li>
      <strong>{date.name}</strong>
      <div>
        <Days {date} style="short" />
        {#if date.reason}<p class="quiet">{reasons[date.reason]}</p>{/if}
        {#if date.close}<p class="quiet">A few minutes decide this date, so other calendars may differ by a day.</p>{/if}
      </div>
    </li>
  {:else}
    <li>The dates in this copy of the app have run out. Update the app to get more.</li>
  {/each}
</ul>
{#if dates.length > shown + 1}
  <button type="button" onclick={() => (shown += 18)}>Show more dates</button>
{/if}

<details>
<summary>Why there are sometimes two dates</summary>
<p>
  Ekadashi is the eleventh lunar day after each new and full moon. It can begin at any hour, so there are rules for which
  day to fast. Smarta households go by the lunar day at sunrise. Vaishnavas also need the tenth lunar day to be over 96
  minutes before sunrise, and otherwise fast a day later.
</p>
<p>
  <a href="https://github.com/pikulsomesh/shloka-path/blob/main/docs/ekadashi.md">How the dates are worked out and checked</a>
</p>
</details>

<style>
  .quiet { color: var(--muted); }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; margin-top: 1.25rem; }
  .actions a { line-height: 3rem; }
  h3 { margin-top: 1rem; font-size: 1.1rem; }
  ul { list-style: none; margin: 1rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { display: grid; grid-template-columns: minmax(8.5rem, 1fr) 3fr; gap: 0 1rem; padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
  strong { padding-top: 0.25rem; font: 700 1.1rem/1.4 var(--verse); }
  button { padding: 0 1rem; line-height: 2.75rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--raised); cursor: pointer; }
  details { margin-top: 1.5rem; }
  summary { line-height: 2.75rem; cursor: pointer; color: var(--accent); }
  li p { margin: 0.25rem 0; }
</style>
