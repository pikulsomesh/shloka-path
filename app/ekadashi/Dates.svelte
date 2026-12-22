<script lang="ts">
  import { isElsewhere, localTimeAt } from '../almanac/clock'
  import { chosen } from '../almanac/place.svelte'
  import { onArrival } from '../lib/local'
  import MoreLinks from '../lib/MoreLinks.svelte'
  import { findVerse } from '../lib/text'
  import BreakFast from './BreakFast.svelte'
  import { breaksOn, endingsOf, iskconReason, isOver, reasons, upcoming, whenIs, writeDate } from './calendar'
  import Days from './Days.svelte'
  import { ekadashiDays } from './city-days.svelte'
  import { PLACE, savedPlace, savePlace } from './saved'
  import StartReading from './StartReading.svelte'
  import { currentDay, currentTime } from './today.svelte'
  import { t } from '../lib/labels'

  const day = currentDay()
  let shown = $state(6)
  const dates = $derived(upcoming(day.value))
  const next = $derived(dates[0])
  const endings = $derived(breaksOn(day.value))
  const time = currentTime()
  const now = $derived(localTimeAt(time.value, chosen.place.timeZone))
  const city = $derived(chosen.place)
  let placeId = $state(savedPlace())
  $effect(() => onArrival([PLACE], () => (placeId = savedPlace())))
  const place = $derived(findVerse(placeId ?? '')?.verse)
</script>

<h1>Ekadashi</h1>
<p class="city">Dates for {city.name}. <a href="#/ekadashi/city">Change city</a></p>
{#if isElsewhere(city.timeZone)}
  <p class="quiet">The clock on this device is not on {city.name} time. If you are in another city, choose it to get the right days and times.</p>
{/if}
<p class="quiet" role="status">
  {#if ekadashiDays.state === 'working'}
    Working out the dates for {city.name} on this device…
  {:else if ekadashiDays.state === 'failed'}
    The dates for {city.name} could not be worked out. Close the app and open it again, or choose another city.
  {/if}
</p>

{#if endings.length > 0}
  <h2>{endings.every((ending) => isOver(ending, now)) ? 'Today’s time to break the fast has passed' : 'Break the fast today'}</h2>
  <BreakFast {endings} {now} />
{/if}

{#if next}
  <h2>{t(next.name)} Ekadashi is {whenIs(next, day.value)}</h2>
  <Days date={next} />
  {#if next.reason}<p class="quiet">{t(reasons[next.reason])}</p>{/if}
  {#if next.close}<p class="quiet">A few minutes decide this date, so other calendars may differ by a day.</p>{/if}
  {#if next.iskcon}<p class="quiet">ISKCON temples may fast a day later, on {writeDate(next.iskcon)}. {t(iskconReason)}</p>{/if}
  <h3>When to break the fast</h3>
  <BreakFast endings={endingsOf(next)} dated />
{/if}

<p class="actions">
  <StartReading />
  {#if place}
    <a class="again" href="#/ekadashi/read" onclick={() => savePlace(null)}>Start from the beginning</a>
  {/if}
</p>
<p class="quiet">The whole Sahasranāma on one page. Your place is kept if you stop.</p>
<MoreLinks on="ekadashi" title="More for Ekadashi" />

{#if dates.length > 0}
<h2>Dates for {city.name}</h2>
<p><a class="add" href="#/ekadashi/calendar">Add to my calendar</a></p>
<p>
  These are calculated from the positions of the sun and moon, not copied from a calendar. If your temple gives another
  day or time, follow your temple.
</p>
<ul>
  {#each dates.slice(1, shown + 1) as date (date.smarta)}
    <li>
      <strong>{t(date.name)}</strong>
      <div>
        <Days {date} style="short" />
        {#if date.reason}<p class="quiet">{t(reasons[date.reason])}</p>{/if}
        {#if date.iskcon}<p class="quiet">ISKCON temples may fast on {writeDate(date.iskcon, 'short')}. {t(iskconReason)}</p>{/if}
        {#if date.close}<p class="quiet">A few minutes decide this date, so other calendars may differ by a day.</p>{/if}
      </div>
    </li>
  {/each}
</ul>
{#if dates.length > shown + 1}
  <button type="button" onclick={() => (shown += 18)}>Show more dates</button>
{/if}
{:else if ekadashiDays.state === 'ready'}
  <p>The dates in this copy of the app have run out. Update the app to get more.</p>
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
  .city a, .add { line-height: 2.75rem; }
  button { padding: 0 1rem; line-height: 2.75rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--raised); cursor: pointer; }
  details { margin-top: 1.5rem; }
  summary { line-height: 2.75rem; cursor: pointer; color: var(--accent); }
  li p { margin: 0.25rem 0; }
</style>
