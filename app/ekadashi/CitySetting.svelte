<script lang="ts">
  import { chosen } from '../almanac/place.svelte'
</script>

<h2>City</h2>
<p>{chosen.place.name}. <a class="go" href="#/ekadashi/city">Change city</a></p>
<p class="quiet">Ekadashi and festival days, and the time to break a fast, follow the sunrise in your city. It is kept only on this device.</p>

<style>
  .quiet { color: var(--muted); }
</style>
