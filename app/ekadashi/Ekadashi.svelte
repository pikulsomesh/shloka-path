<script lang="ts">
  import { tick } from 'svelte'
  import Dates from './Dates.svelte'
  import Reading from './Reading.svelte'

  /** Nothing for the dates, or "read" for the reading. */
  let { rest }: { rest: string[] } = $props()

  const reading = $derived(rest[0] === 'read')

  $effect(() => {
    // The reading finds its own place.
    if (!reading) tick().then(() => window.scrollTo(0, 0))
  })
</script>

{#if reading}<Reading />{:else}<Dates />{/if}
