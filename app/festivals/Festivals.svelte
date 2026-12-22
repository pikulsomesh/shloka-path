<script lang="ts">
  import { plain } from '../almanac/cities'
  import { isElsewhere } from '../almanac/clock'
  import { calendarFile, saveCalendar } from '../almanac/ics'
  import { chosen } from '../almanac/place.svelte'
  import { daysBetween } from '../ekadashi/calendar'
  import { currentDay } from '../ekadashi/today.svelte'
  import { about } from './about'
  import { festivalDays } from './days.svelte'
  import { festivalEvents } from './events'
  import { firstDay, upcomingFestivals, whenFestival } from './festivals'
  import Observed from './Observed.svelte'
  import ToRead from './ToRead.svelte'
  import { t } from '../lib/labels'
  import { holdInView } from '../lib/scroll'

  /** Nothing, or a festival to open at. */
  let { rest }: { rest: string[] } = $props()

  const day = currentDay()
  const city = $derived(chosen.place)
  const upcoming = $derived(upcomingFestivals(day.value))
  /** The next time each festival comes, soonest first. */
  const next = $derived(
    upcoming.filter((festival, i, list) => list.findIndex(({ id }) => id === festival.id) === i),
  )
  let message = $state('')

  // Once, because the dates can arrive after the page has opened.
  let opened = ''
  $effect(() => {
    const [id = ''] = rest
    if (id === opened || !next.some((festival) => festival.id === id)) return
    opened = id
    void holdInView(document.getElementById(id)!)
  })

  function add() {
    const file = `festivals-${plain(city.name).replaceAll(' ', '-')}.ics`
    const year = upcoming.filter((festival) => daysBetween(day.value, firstDay(festival)) <= 365)
    saveCalendar(calendarFile(festivalEvents(year, city.name), t`Festival days in ${city.name}`), file)
    message = t`Saved as ${file}. If your calendar does not open by itself, open the file from your downloads.`
  }
</script>

<p><a class="back" href="#/ekadashi">Ekadashi days</a></p>
<h1>Festival days</h1>
<p class="city">Dates for {city.name}. <a href="#/ekadashi/city">Change city</a></p>
{#if isElsewhere(city.timeZone)}
  <p class="quiet">The clock on this device is not on {city.name} time. If you are in another city, choose it to get the right days.</p>
{/if}
<p>If your temple or family keeps another day, follow them.</p>
<p class="quiet" role="status">
  {#if festivalDays.state === 'working'}
    Working out the days for {city.name} on this device…
  {:else if festivalDays.state === 'failed'}
    The days for {city.name} could not be worked out. Close the app and open it again, or choose another city.
  {/if}
</p>

{#each next as festival (festival.id)}
  <section class="card" aria-labelledby={festival.id}>
    <h2 id={festival.id}>{about[festival.id].title}</h2>
    <p class="when">This {whenFestival(festival, day.value)}.</p>
    <Observed {festival} style="short" />
    <p>{t(about[festival.id].marks)}</p>
    {#if about[festival.id].differs}<p class="quiet">{t(about[festival.id].differs!)}</p>{/if}
    <h3>To read</h3>
    <ToRead id={festival.id} />
  </section>
{:else}
  {#if festivalDays.state === 'ready'}<p>The dates in this copy of the app have run out. Update the app to get more.</p>{/if}
{/each}

{#if next.length > 0}
  <p><button type="button" onclick={add}>Add these to my calendar</button></p>
  <p class="quiet">The next 12 months, as all-day entries for both Smarta and Vaishnava days.</p>
{/if}
<p role="status">{message}</p>

<details>
  <summary>How these days are found</summary>
  <p>
    They are calculated from the positions of the sun and moon, and agree with published calendars for Dallas,
    London, Mumbai and Melbourne in 2026, and for ISKCON Houston from 2025 to 2027, apart from one day that is given as
    two possible days. Smarta days go by the lunar day at midday, sunset or midnight, depending
    on the festival. Vaishnava days go by the lunar day at sunrise.
  </p>
  <p>
    The birth days of Rāmānuja, Nammāḻvār and Āṇḍāl go by the moon’s star at sunrise, in a month of the sun. If the star
    comes twice in that month, the later day is given. They agree with published calendars for twelve places, for some years
    from 2020 to 2030. We do not give Śrī Jayantī by the star Rohiṇī, because temples follow different rules for it.
  </p>
  <p>The descriptions and the choice of readings were written by Claude and are not checked by a person yet.</p>
  <p><a href="https://github.com/pikulsomesh/shloka-path/blob/main/docs/festivals.md">The rules, and what is uncertain</a></p>
</details>

<style>
  .back { line-height: 2.75rem; }
  .quiet { color: var(--muted); }
  .city a { line-height: 2.75rem; }
  button { padding: 0 1rem; line-height: 2.75rem; border: 1px solid var(--line); border-radius: 0.6rem; background: var(--raised); cursor: pointer; }
  .when { margin: 0.25rem 0; font-weight: 600; }
  h3 { margin: 0.75rem 0 0; font-size: 1.1rem; }
  section { margin: 1rem 0; }
  summary { line-height: 2.75rem; cursor: pointer; color: var(--accent); }
</style>
