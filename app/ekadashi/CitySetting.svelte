<script lang="ts">
  import { chosen } from '../almanac/place.svelte'
</script>

<h2>City for Ekadashi dates</h2>
<p>{chosen.place.name}. <a href="#/ekadashi/city">Change city</a></p>

<style>
  a { line-height: 2.75rem; }
</style>
