<script lang="ts">
  import { citiesOnThisClock, findCities, loadCities, type ListedCity } from './cities'

  interface Props {
    label: string
    onchoose: (city: ListedCity) => void
    /** What to do when no city is found. */
    advice: string
    /** Offers cities in the device's time zone before anything is typed. */
    guess?: boolean
  }
  let { label, onchoose, advice, guess = false }: Props = $props()
  const id = $props.id()

  let typed = $state('')
  let cities = $state.raw<ListedCity[]>([])
  let failed = $state(false)
  loadCities().then((list) => (cities = list), () => (failed = true))

  const searching = $derived(typed.trim() !== '')
  const shown = $derived(searching ? findCities(typed, cities) : guess ? citiesOnThisClock(cities) : [])
</script>

<label for={id}>{label}</label>
<input
  {id} type="search" bind:value={typed} autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search"
  onkeydown={(event) => { if (event.key === 'Enter') event.preventDefault() }}
/>

<p role="status">
  {#if failed}
    The list of cities could not be opened. Close the app and open it again.
  {:else if cities.length === 0}
    Opening the list of cities…
  {:else if !searching}
    {guess ? 'Large cities in your device’s time zone:' : ''}
  {:else if shown.length === 0}
    No city found. {advice}
  {:else}
    {shown.length === 1 ? '1 city' : `${shown.length} cities`} shown.
  {/if}
</p>
<ul>
  {#each shown as city (`${city.name}, ${city.region}`)}
    <li><button type="button" class="opens" onclick={() => onchoose(city)}>{city.name} <span>{city.region}</span></button></li>
  {/each}
</ul>

<style>
  label { display: block; margin-top: 1rem; font-weight: 600; }
  input { width: 100%; max-width: 26rem; min-height: 3rem; margin-top: 0.3rem; padding: 0 0.9rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: inherit; }
  p { margin: 0.5rem 0; }
  ul { list-style: none; max-width: 26rem; margin: 0 0 1.5rem; padding: 0; }
  li { border-bottom: 1px solid var(--line); }
  button { width: 100%; padding: 0.7rem 0.25rem; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 600; text-align: start; cursor: pointer; }
  button span { display: block; color: var(--muted); font-weight: 400; }
</style>
