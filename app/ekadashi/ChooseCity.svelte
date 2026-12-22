<script lang="ts">
  import type { ListedCity } from '../almanac/cities'
  import CitySearch from '../almanac/CitySearch.svelte'
  import { chosen, choosePlace } from '../almanac/place.svelte'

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
<CitySearch
  label="City" guess onchoose={choose}
  advice="Try a larger one nearby. Places so far north that the sun does not rise every day are left out."
/>
<p class="quiet">
  The search happens on this device, and your city is kept only here. The app never asks for your location. For a small
  town, the nearest larger one gives almost the same times.
</p>

<style>
  .back { line-height: 2.75rem; }
  .quiet { color: var(--muted); }
</style>
