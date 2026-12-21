<script lang="ts">
  import { upcoming, whenIs } from './calendar'
  import Days from './Days.svelte'
  import { currentDay } from './today.svelte'

  const day = currentDay()
  const next = $derived(upcoming(day.value)[0])
</script>

{#if next}
  <section aria-labelledby="next-ekadashi">
    <h2 id="next-ekadashi">{next.name} Ekadashi is {whenIs(next, day.value)}</h2>
    <Days date={next} />
    <p><a href="#/ekadashi">Ekadashi reading and dates</a></p>
  </section>
{/if}
