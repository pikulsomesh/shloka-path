<script lang="ts">
  import BreakFast from './BreakFast.svelte'
  import { breaksOn, isSoon, upcoming, whenIs } from './calendar'
  import { currentDay } from './today.svelte'
  import { t } from '../lib/labels'

  const day = currentDay()
  const next = $derived(upcoming(day.value)[0])
  const endings = $derived(breaksOn(day.value))
</script>

{#if endings.length > 0}
  <section class="card" aria-labelledby="break-fast">
    <h2 id="break-fast">Break the Ekadashi fast today</h2>
    <BreakFast {endings} />
  </section>
{/if}
<!-- When it is today or tomorrow, the opening panel of Today says so instead. -->
{#if next && !isSoon(next, day.value)}
  <p class="card"><a href="#/ekadashi">{t(next.name)} Ekadashi</a> is {whenIs(next, day.value)}.</p>
{/if}
