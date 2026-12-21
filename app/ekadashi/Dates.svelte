<script lang="ts">
  import { findVerse } from '../lib/text'
  import { reasons, upcoming, whenIs } from './calendar'
  import Days from './Days.svelte'
  import { savedPlace, savePlace } from './saved'
  import { currentDay } from './today.svelte'

  const SHOWN = 24

  const day = currentDay()
  const dates = $derived(upcoming(day.value).slice(0, SHOWN + 1))
  const next = $derived(dates[0])
  const place = findVerse(savedPlace() ?? '')?.verse
</script>

<h1>Ekadashi</h1>

{#if next}
  <h2>{next.name} Ekadashi is {whenIs(next, day.value)}</h2>
  <Days date={next} />
  {#if next.reason}<p class="quiet">{reasons[next.reason]}</p>{/if}
  {#if next.close}<p class="quiet">A few minutes decide this date, so other calendars may differ by a day.</p>{/if}
{/if}

<p class="actions">
  {#if place}
    <a class="start" href="#/ekadashi/read">Continue the reading{place.number ? ` from verse ${place.number}` : ''}</a>
    <a class="again" href="#/ekadashi/read" onclick={() => savePlace(null)}>Start from the beginning</a>
  {:else}
    <a class="start" href="#/ekadashi/read">Start the reading</a>
  {/if}
</p>
<p class="quiet">The whole text on one page, split into pieces that are easy to say. Your place is kept if you stop.</p>

<h2>Dates for Dallas</h2>
<p>
  These are calculated from the positions of the sun and moon, not copied from a calendar. If your temple gives another
  day, follow your temple.
</p>
<ul>
  {#each dates.slice(1) as date (date.smarta)}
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

<h2>Why there are sometimes two dates</h2>
<p>
  Ekadashi is the eleventh lunar day after each new and full moon. It can begin at any hour, so there are rules for which
  day to fast. Smarta households go by the lunar day at sunrise. Vaishnavas also need the tenth lunar day to be over 96
  minutes before sunrise, and otherwise fast a day later.
</p>
<p>
  <a href="https://github.com/pikulsomesh/shloka-path/blob/main/docs/ekadashi.md">How the dates are worked out and checked</a>
</p>

<style>
  .quiet { color: var(--muted); }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; margin-top: 1.25rem; }
  .actions a { line-height: 3rem; }
  .start { padding: 0 1.4rem; border-radius: 0.6rem; background: var(--action); color: var(--on-action); text-decoration: none; font-weight: 600; }
  ul { list-style: none; margin: 1rem 0; padding: 0; border-top: 1px solid var(--line); }
  li { display: grid; grid-template-columns: minmax(8.5rem, 1fr) 3fr; gap: 0 1rem; padding: 0.6rem 0; border-bottom: 1px solid var(--line); }
  strong { padding-top: 0.25rem; font: 700 1.1rem/1.4 var(--verse); }
  li p { margin: 0.25rem 0; }
</style>
