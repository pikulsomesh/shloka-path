<script lang="ts">
  import { citiesOnThisClock, findCities, loadCities, type ListedCity } from '../almanac/cities'
  import { chosen, choosePlace } from '../almanac/place.svelte'

  let typed = $state('')
  let cities = $state.raw<ListedCity[]>([])
  let failed = $state(false)
  loadCities().then((list) => (cities = list), () => (failed = true))

  const searching = $derived(typed.trim() !== '')
  const shown = $derived(searching ? findCities(typed, cities) : citiesOnThisClock(cities))

  function choose({ name, latitude, longitude, timeZone }: ListedCity) {
    choosePlace({ name, latitude, longitude, timeZone })
    location.hash = '#/ekadashi'
  }
</script>

<p><a class="back" href="#/ekadashi">Back to Ekadashi</a></p>
<h1>Choose your city</h1>
<p>
  Fasting days and the time to break the fast depend on where you are. Now: <strong>{chosen.place.name}</strong>.
</p>
<label for="city">City</label>
<input id="city" type="search" bind:value={typed} autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="search" />

<p role="status">
  {#if failed}
    The list of cities could not be opened. Close the app and open it again.
  {:else if cities.length === 0}
    Opening the list of cities…
  {:else if !searching}
    Large cities in your device's time zone:
  {:else if shown.length === 0}
    No city found. Try a larger one nearby. Places so far north that the sun does not rise every day are left out.
  {:else}
    {shown.length === 1 ? '1 city' : `${shown.length} cities`} shown.
  {/if}
</p>
<ul>
  {#each shown as city (`${city.name}, ${city.region}`)}
    <li><button type="button" onclick={() => choose(city)}>{city.name} <span>{city.region}</span></button></li>
  {/each}
</ul>
<p class="quiet">
  The search happens on this device, and your city is kept only here. The app never asks for your location. For a small
  town, the nearest larger one gives almost the same times.
</p>

<style>
  .back { line-height: 2.75rem; }
  .quiet { color: var(--muted); }
  label { display: block; margin-top: 1rem; font-weight: 600; }
  input { width: 100%; max-width: 26rem; min-height: 3rem; margin-top: 0.3rem; padding: 0 0.9rem; border: 1px solid var(--muted); border-radius: 0.6rem; background: var(--raised); color: var(--ink); font: inherit; }
  ul { list-style: none; max-width: 26rem; margin: 0 0 1.5rem; padding: 0; border-top: 1px solid var(--line); }
  li { border-bottom: 1px solid var(--line); }
  button { width: 100%; padding: 0.7rem 0.25rem; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 600; text-align: start; cursor: pointer; }
  button span { display: block; color: var(--muted); font-weight: 400; }
</style>
