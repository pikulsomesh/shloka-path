<script lang="ts">
  import { isSoon, upcoming, whenIs } from './calendar'
  import Days from './Days.svelte'
  import { currentDay } from './today.svelte'

  const day = currentDay()
  const next = $derived(upcoming(day.value)[0])
</script>

{#if next && isSoon(next, day.value)}
  <section aria-labelledby="next-ekadashi">
    <h2 id="next-ekadashi">{next.name} Ekadashi is {whenIs(next, day.value)}</h2>
    <Days date={next} />
    <p class="actions"><a class="filled" href="#/ekadashi/read">Start the full reading</a> <a href="#/ekadashi">Dates</a></p>
  </section>
{:else if next}
  <p><a href="#/ekadashi">{next.name} Ekadashi</a> is {whenIs(next, day.value)}.</p>
{/if}

<style>
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; }
  .actions a { line-height: 3rem; }
  .filled { padding: 0 1.4rem; border-radius: 0.6rem; background: var(--ink); color: var(--paper); text-decoration: none; font-weight: 600; }
</style>
