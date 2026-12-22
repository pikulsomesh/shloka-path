<script lang="ts">
  import { settings } from '../lib/settings.svelte'
</script>

<!-- Stands below meanings that may be translated. In English there is nothing to say. -->
{#if settings.meanings !== 'en'}<p><a href="#/help/unreviewed">Unreviewed translation</a></p>{/if}

<style>
  p { margin: 0.35rem 0 0; font-size: 0.9rem; }
</style>
