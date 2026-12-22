<script lang="ts">
  import { calendarFile, saveCalendar } from '../almanac/ics'
  import { chosen, isDallas } from '../almanac/place.svelte'
  import Choice from '../lib/Choice.svelte'
  import { daysBetween, upcoming } from './calendar'
  import { ekadashiDays } from './city-days.svelte'
  import { ekadashiEvents } from './events'
  import { savedKeeps, saveKeeps } from './saved'
  import { currentDay } from './today.svelte'
  import { t } from '../lib/labels'

  const day = currentDay()
  const city = $derived(chosen.place)
  const dates = $derived(upcoming(day.value).filter((date) => daysBetween(day.value, date.smarta) <= 365))
  let keeps = $state(savedKeeps())
  $effect(() => saveKeeps(keeps))
  let message = $state('')

  const followed = new URL(`${import.meta.env.BASE_URL}calendar/ekadashi-dallas.ics`, location.href)
  const webcal = `webcal://${followed.host}${followed.pathname}`

  function add() {
    const file = `ekadashi-${city.name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
    saveCalendar(calendarFile(ekadashiEvents(dates, keeps, city), t`Ekadashi in ${city.name}`), file)
    message = t`Saved as ${file}. If your calendar does not open by itself, open the file from your downloads.`
  }
</script>

<p><a class="back" href="#/ekadashi">Back to Ekadashi</a></p>
<h1>Add to my calendar</h1>
<p>
  This puts the next 12 months of Ekadashis in {city.name} into your calendar: a note at 6 PM the evening before, the
  day itself, and the time to break the fast. <a href="#/ekadashi/city">Change city</a>
</p>
<Choice
  label="Which days"
  bind:value={keeps}
  options={[{ value: 'both', label: 'Both' }, { value: 'smarta', label: 'Smarta' }, { value: 'vaishnava', label: 'Vaishnava' }]}
/>
{#if dates.length > 0}
  <p class="go"><button class="filled" type="button" onclick={add}>Add to my calendar</button></p>
{:else if ekadashiDays.state === 'working'}
  <p role="status">Working out the dates for {city.name} on this device…</p>
{:else}
  <p role="status">There are no dates to add for {city.name}. Update the app, or choose another city.</p>
{/if}
<p role="status">{message}</p>
<p class="quiet">
  Reminders come from your calendar, not from this app. Open one of the new entries and check that it has an alert.
</p>

{#if isDallas(city)}
  <h2>Or follow the Dallas calendar</h2>
  <p>
    Your calendar then gets new and corrected dates by itself, and you can remove them all at once. It has both Smarta
    and Vaishnava days.
  </p>
  <ul>
    <li><a href="https://calendar.google.com/calendar/r?cid={encodeURIComponent(webcal)}" target="_blank" rel="noreferrer">Follow in Google Calendar</a>. Do this on a computer, and the dates also appear on your phone.</li>
    <li><a href={webcal}>Follow in Apple Calendar</a></li>
  </ul>
{/if}

<style>
  .back { line-height: 2.75rem; }
  li { padding: 0.6rem 0; }
  .go { margin: 1.25rem 0; }
  .quiet { color: var(--muted); }
  ul { margin: 0; padding: 0; list-style: none; }
</style>
