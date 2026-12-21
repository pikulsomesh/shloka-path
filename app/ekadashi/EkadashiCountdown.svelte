<script lang="ts">
  import { isSoon, upcoming, whenIs } from './calendar'
  import { currentDay } from './today.svelte'

  const day = currentDay()
  const next = $derived(upcoming(day.value)[0])
</script>

<!-- When it is today or tomorrow, the opening panel of Today says so instead. -->
{#if next && !isSoon(next, day.value)}
  <p class="card"><a href="#/ekadashi">{next.name} Ekadashi</a> is {whenIs(next, day.value)}.</p>
{/if}
