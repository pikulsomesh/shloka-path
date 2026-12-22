<script lang="ts">
  import { tick } from 'svelte'
  import { settings } from '../lib/settings.svelte'
  import { progress } from '../progress/progress.svelte'
  import AddToCalendar from './AddToCalendar.svelte'
  import ChooseCity from './ChooseCity.svelte'
  import Dates from './Dates.svelte'
  import Reading from './Reading.svelte'
  import ReadingPages from './ReadingPages.svelte'

  /** Nothing for the dates, "read" for the reading, "city" to choose a city, or "calendar" to add the dates to one. */
  let { rest }: { rest: string[] } = $props()

  const reading = $derived(rest[0] === 'read')

  /** Set when a reading ends, until the learner starts another or leaves this page. */
  let finished = $state(false)

  $effect(() => {
    if (reading) finished = false
  })

  $effect(() => {
    // Every other page opens at its top. The reading finds its own place.
    if (rest[0] !== 'read') tick().then(() => window.scrollTo(0, 0))
  })
</script>

<!-- Always here, so that screen readers notice when it fills. -->
<p role="status">
  {#if finished && !reading}
    Reading finished. That makes {progress.readings} full {progress.readings === 1 ? 'reading' : 'readings'}.
  {/if}
</p>
{#if reading && settings.pages !== 'scroll'}
  <ReadingPages onfinish={() => (finished = true)} />
{:else if reading}
  <Reading onfinish={() => (finished = true)} />
{:else if rest[0] === 'city'}
  <ChooseCity />
{:else if rest[0] === 'calendar'}
  <AddToCalendar />
{:else}
  <Dates />
{/if}

<style>
  p { margin: 0; color: var(--muted); }
</style>
