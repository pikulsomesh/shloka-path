<script lang="ts">
  import { tick } from 'svelte'
  import { progress } from '../progress/progress.svelte'
  import Dates from './Dates.svelte'
  import Reading from './Reading.svelte'

  /** Nothing for the dates, or "read" for the reading. */
  let { rest }: { rest: string[] } = $props()

  const reading = $derived(rest[0] === 'read')

  /** Set when a reading ends, until the learner starts another or leaves this page. */
  let finished = $state(false)

  $effect(() => {
    if (reading) finished = false
  })

  $effect(() => {
    // The reading finds its own place.
    if (!reading) tick().then(() => window.scrollTo(0, 0))
  })
</script>

<!-- Always here, so that screen readers notice when it fills. -->
<p role="status">
  {#if finished && !reading}
    Reading finished. That makes {progress.readings} full {progress.readings === 1 ? 'reading' : 'readings'}.
  {/if}
</p>
{#if reading}<Reading onfinish={() => (finished = true)} />{:else}<Dates />{/if}

<style>
  p { margin: 0; color: var(--muted); }
</style>
